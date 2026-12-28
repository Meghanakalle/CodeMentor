# pyrefly: ignore[missing-import]
from django.shortcuts import get_object_or_404
# pyrefly: ignore[missing-import]
from rest_framework import status
# pyrefly: ignore[missing-import]
from rest_framework.response import Response
# pyrefly: ignore[missing-import]
from rest_framework.views import APIView

from .llm_service import LLMServiceError, analyze_submission, generate_practice_questions
from .models import DebugSession, PracticeQuestion
from .serializers import (
    CreateDebugSessionSerializer,
    DebugSessionDetailSerializer,
    DebugSessionListSerializer,
    PatchDebugSessionSerializer,
    PracticeQuestionSerializer,
)


class SessionListCreateView(APIView):
    def get(self, request):
        queryset = DebugSession.objects.all().order_by("-created_at", "-id")
        language = request.query_params.get("language")
        difficulty = request.query_params.get("difficulty")

        if language and language.lower() != "all":
            queryset = queryset.filter(language__iexact=language.strip())
        if difficulty and difficulty.lower() != "all":
            queryset = queryset.filter(difficulty__iexact=difficulty.strip())

        serializer = DebugSessionListSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CreateDebugSessionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        try:
            llm_result = analyze_submission(
                language=data["language"],
                code_snippet=data["code_snippet"],
                error_message=data["error_message"],
                question=data["question"],
            )
        except LLMServiceError as exc:
            return Response(
                {"detail": f"AI analysis unavailable: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        session = DebugSession.objects.create(
            title=llm_result["title"],
            language=data["language"],
            difficulty=llm_result["difficulty"],
            code_snippet=data["code_snippet"],
            error_message=data["error_message"],
            question=data["question"],
            analysis=llm_result["analysis"],
        )

        out = DebugSessionDetailSerializer(session)
        return Response(out.data, status=status.HTTP_201_CREATED)


class SessionDetailView(APIView):
    def get(self, request, pk: int):
        session = get_object_or_404(DebugSession.objects.prefetch_related("practice_questions"), pk=pk)
        return Response(DebugSessionDetailSerializer(session).data, status=status.HTTP_200_OK)

    def patch(self, request, pk: int):
        session = get_object_or_404(DebugSession, pk=pk)
        serializer = PatchDebugSessionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        update_fields = []
        if "helpful" in data:
            session.helpful = data["helpful"]
            update_fields.append("helpful")
        if "difficulty" in data:
            session.difficulty = data["difficulty"]
            update_fields.append("difficulty")

        session.save(update_fields=update_fields)
        return Response(DebugSessionDetailSerializer(session).data, status=status.HTTP_200_OK)

    def delete(self, request, pk: int):
        session = get_object_or_404(DebugSession, pk=pk)
        session.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SessionPracticeView(APIView):
    def post(self, request, pk: int):
        session = get_object_or_404(DebugSession, pk=pk)
        concept = ""
        if isinstance(session.analysis, dict):
            concept = str(session.analysis.get("concept", "")).strip()
        if not concept:
            concept = session.title

        try:
            generated = generate_practice_questions(
                language=session.language,
                difficulty=session.difficulty,
                concept=concept,
                title=session.title,
            )
        except LLMServiceError as exc:
            return Response(
                {"detail": f"Practice generation failed: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        created_questions = [
            PracticeQuestion.objects.create(
                session=session,
                difficulty=item["difficulty"],
                question=item["question"],
                hint=item["hint"],
                sample_answer=item["sample_answer"],
            )
            for item in generated
        ]

        return Response(
            PracticeQuestionSerializer(created_questions, many=True).data,
            status=status.HTTP_201_CREATED,
        )