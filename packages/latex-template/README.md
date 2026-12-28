# LaTeX Template

## Directory Structure

- `LICENSE.md`: MIT license terms.
- `Makefile`: Build targets (`make`, `make xelatex`, `make full`, `make clean`, `make clean-all`, `make view`).
- `RESUME.tex`: Base LaTeX resume template with layout packages and custom commands.

## License

This template is distributed under the MIT License. See `LICENSE.md` for the full license text.

## LaTeX Data Types and Generator Integration

`packages/latex/src/generator.ts` converts a `ResumeDocument` into a LaTeX source document using the same preamble structure and macro conventions as `RESUME.tex`:

- `ResumeDocument.contact` (`ContactInfo`): Rendered into the document header by `buildHeading()` and `formatContactLink()` (name, phone, email, LinkedIn, GitHub, and portfolio links).
- `ResumeDocument.sections` (`ResumeSection[]`): Rendered into `\section{}` blocks and `\resumeItem{}` bullet lists by `sectionToLatex()`.
- `LATEX_PREAMBLE`: Emits the document class, required packages (`geometry`, `hyperref`, `fontawesome5`, `multicol`, etc.), and custom macros (`\resumeItem`, `\resumeSubheading`, `\resumeProjectHeading`).
- `escapeLatex()`: Escapes LaTeX special characters in user text before inserting it into the output.
- `generateLatex()`: Combines `LATEX_PREAMBLE`, the heading, and the formatted sections inside `\begin{document} ... \end{document}`.
