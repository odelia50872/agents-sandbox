# רשת סוכני Claude Code — מדריך שימוש

## מה יש כאן
- `.claude/agents/` — שבעה סוכנים כלליים: `ceo`, `pm`, `cto`, `backend-dev`, `web-dev`, `android-dev`, `qa`. אין בהם שום דבר ספציפי לפרויקט.
- `.claude/skills/` — ארבע פקודות זרימה: `/idea`, `/adopt`, `/run-card`, `/standup`.
- `.claude/settings.json` — הסשן הראשי רץ כ-`ceo` (`"agent": "ceo"`), הרשאות, ו-hook ל-Trello.
- `.claude/hooks/trello-guard.mjs` — מבקש אישור לפני כל ארכוב או מחיקה ב-Trello.
- `CLAUDE.md` — **Project Config** (כל מה שספציפי לפרויקט), תבנית כרטיס וזרימות.

## איך עובדים
1. פותחים את Claude Code בתיקיית הפרויקט. הסשן הראשי הוא ה-CEO.
   (אם צריך במפורש: `claude --agent ceo`.)
2. `/standup` — מצב הלוח.
3. `/idea <תיאור>` — PM כותב ספק Draft. ה-CEO עוצר ומציג שאלות.
   עונים, מאשרים את הספק (משנים ל-`Status: Approved`), ואז CTO מציע ADRs → אישור → חוזה וכרטיסים ב-Backlog → עצירה.
4. `/run-card SBX-001` — כרטיס אחד עובר את כל הזרימה: PM → מפתח → QA + CTO → PM → Done.
5. `/adopt` — בפרויקט קיים: דוח פערים ב-`docs/reports/adoption-report.md`, בלי לשנות מסמכים.

## כללים חשובים
- רק ה-CEO מזיז כרטיסים בין רשימות. שאר הסוכנים כותבים הערות: `READY`, `DONE`, `PASS`/`FAIL`, `APPROVED`/`CHANGES REQUESTED`, `SPEC OK`, `BLOCKED`.
- רק את מאשרת ספקים (`Approved`) ו-ADRs (`Accepted`).
- כל כרטיס עובד ב-branch משלו. אין push ואין merge בלי אישור.
- הגבלת כלים ב-Trello היא לפי כלי ולא לפי פעולה. ההגבלה "רק הערות" נאכפת בהוראות הסוכן, וארכוב נאכף ב-hook.

## העברה לפרויקט חדש
1. מעתיקים את `.claude/` (agents, skills, hooks, settings.json) לפרויקט.
2. מעתיקים מ-`CLAUDE.md` את כל מה שמתחת ל-Project Config, ומעדכנים את Project Config:
   שם, קידומת כרטיסים, סטאק, טבלת תיקיות, טבלת פלטפורמות (Active), פקודות, כתובת הלוח, שמות הרשימות והתוויות, קונבנציית branches.
3. אם שמות הרשימות בלוח שונים, מעדכנים אותם גם בטבלת המעברים ב-`ceo.md` ובשלבים של `run-card`.
4. אם חיבור ה-Trello בשם אחר מ-`claude_ai_Trello`, מעדכנים את שמות הכלים בסוכנים וב-settings.json.
5. בפרויקט שכבר יש לו מסמכים: מריצים קודם `/adopt` וקוראים את הדוח לפני כל `/idea` או `/run-card`.
