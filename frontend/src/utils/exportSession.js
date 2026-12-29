export function formatSessionMarkdown(session) {
    if (!session) return "";
    const analysis = session.analysis || {};
    const hints = Array.isArray(analysis.hints) ? analysis.hints : [];
    const questions = Array.isArray(session.practice_questions)
        ? session.practice_questions
        : [];

    const lines = [
        `# ${session.title || "Debug Session"}`,
        `- Language: ${session.language || "unknown"}`,
        `- Difficulty: ${session.difficulty || "unknown"}`,
        "",
        "## Concept / Notes",
        analysis.concept || analysis.summary || "N/A",
        "",
        "## Hints",
        ...(hints.length
            ? hints.map((h, i) => `${i + 1}. ${typeof h === "string" ? h : JSON.stringify(h)}`)
            : ["None"]),
        "",
        "## Suggested Correction",
        "```",
        analysis.suggested_correction || analysis.corrected_code || "N/A",
        "```",
    ];

    if (questions.length) {
        lines.push("", "## Practice Questions");
        questions.forEach((q, i) => {
            lines.push(`${i + 1}. ${q.question}`);
            if (q.hint) lines.push(`   - Hint: ${q.hint}`);
            if (q.sample_answer) lines.push(`   - Answer: ${q.sample_answer}`);
        });
    }

    return lines.join("\n");
}

export function downloadSessionMarkdown(session) {
    const md = formatSessionMarkdown(session);
    if (!md) return;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codementor-session-${session.id || "export"}.md`;
    a.click();
    URL.revokeObjectURL(url);
}