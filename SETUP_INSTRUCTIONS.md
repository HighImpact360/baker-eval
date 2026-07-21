# Baker College Program Director Performance Evaluation Form

## Setup Instructions

---

### Overview

This is a complete, interactive HTML form for the Baker College Program Director Performance Evaluation. It includes:

- All 52 questions across 13 sections matching the original form exactly
- Unique evaluation code system for PD/Dean collaboration
- Role-based permissions (PD sees their sections editable, Dean sees theirs)
- AI Assist button on all narrative fields (polishes existing text)
- PDF export generating a combined evaluation document
- Scoring rubric as a persistent slide-out reference panel
- Google Sheets backend via Google Apps Script
- ADA compliant design with Baker College branding
- Auto-save every 60 seconds + manual save button

---

### Files Included

| File | Purpose |
|------|---------|
| `index.html` | The complete form (single-file, self-contained HTML) |
| `google-apps-script.js` | Backend code to deploy as a Google Apps Script Web App |
| `SETUP_INSTRUCTIONS.md` | This file |

---

### Step 1: Set Up Google Apps Script Backend

1. Go to [Google Apps Script](https://script.google.com)
2. Click **"New Project"**
3. Delete the default `Code.gs` content
4. Copy the entire contents of `google-apps-script.js` and paste it into the editor
5. Click **"Save"** (name the project "Baker College PD Evaluation Backend")
6. Click **"Run"** > Select `testSetup` function > Click **"Run"**
   - Grant permissions when prompted (this creates the Google Sheet)
7. Click **"Deploy"** > **"New deployment"**
8. Click the gear icon and select **"Web app"**
9. Set:
   - **Description**: "Baker College PD Evaluation API"
   - **Execute as**: Me
   - **Who has access**: Anyone
10. Click **"Deploy"**
11. Copy the **Web App URL** (looks like `https://script.google.com/macros/s/ABC.../exec`)

---

### Step 2: Configure the HTML Form

1. Open `index.html` in a text editor
2. Find this line near the top of the `<script>` section (around line 1495):
   ```javascript
   const APPS_SCRIPT_URL = '';
   ```
3. Paste your Web App URL between the quotes:
   ```javascript
   const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_ID_HERE/exec';
   ```
4. (Optional) Change the master password on the line above:
   ```javascript
   const MASTER_PASSWORD = 'BakerEval2026';
   ```
5. Save the file

---

### Step 3: Host the Form

#### Option A: Embed in Google Sites (Recommended)

1. Upload `index.html` to a web hosting service. Free options:
   - **GitHub Pages**: Create a repository, upload the file, enable Pages
   - **Netlify**: Drag and drop the file at [netlify.com/drop](https://app.netlify.com/drop)
   - **Google Cloud Storage**: Upload as a public static file
2. Copy the hosted URL
3. In your Google Site:
   - Click **Insert** > **Embed** > **Embed code**
   - Paste: `<iframe src="YOUR_HOSTED_URL" width="100%" height="900" frameborder="0" allow="clipboard-write"></iframe>`
   - Adjust height as needed (recommend 900-1200px)

#### Option B: Direct Link

Simply host the HTML file on any web server and share the direct URL with users.

---

### Step 4: Configure AI Assist (Optional)

The AI Assist feature uses OpenAI's API to refine narrative text. Users will be prompted to enter their API key the first time they click "AI Assist." The key is stored locally in their browser.

To pre-configure an API key for all users, find this line in the JavaScript:
```javascript
const apiKey = localStorage.getItem('baker_openai_key');
```
You can add a default key above it, but be aware this exposes the key in the HTML source.

**Recommended approach**: Let each user enter their own key when prompted, or provide it to them separately.

---

### How It Works

#### Collaboration Flow

1. **Program Director** logs in with the master password and selects "Program Director" role
2. System generates a unique **Evaluation Code** (e.g., BC-A7X9K2)
3. PD completes their self-assessment sections (scores + narratives)
4. PD clicks **Save** and shares the code with their Dean/Supervisor
5. **Dean/Supervisor** logs in, selects "Continue with Code," enters the evaluation code
6. Dean sees PD's entries (read-only) and completes their sections
7. Dean clicks **Save**
8. Either party can click **Export PDF** to generate the combined document

#### Data Storage

- **Local**: Form data is saved to browser localStorage (auto-saves every 60 seconds)
- **Cloud**: When Google Apps Script URL is configured, data also saves to Google Sheets
- **Google Sheet** columns match all 52 form fields plus metadata (evalCode, timestamps, completion status)

#### Security Notes

- The master password is stored in the HTML file (client-side only)
- For production use, consider implementing server-side authentication
- The evaluation code system provides collaboration without individual accounts
- Google Sheets data is accessible to whoever owns the Apps Script deployment

---

### Customization

#### Change Master Password
Edit line ~1494 in `index.html`:
```javascript
const MASTER_PASSWORD = 'YourNewPassword';
```

#### Change Baker College Colors
Edit the CSS variables at the top of the file:
```css
--baker-red: #BE1E2D;
--baker-red-dark: #9A1824;
--baker-red-light: #E8323F;
```

#### Add/Remove Sections
Each section is a `<div class="form-section" id="section-X">` block. Follow the existing pattern to add or modify sections.

---

### ADA Compliance Features

- Skip-to-content link
- ARIA labels on all interactive elements
- Role attributes on navigation and form regions
- Keyboard navigation support (Escape to close modals/panels)
- Color contrast ratio exceeding 4.5:1 for all text
- Focus indicators on all interactive elements
- Semantic HTML structure
- Screen reader compatible form labels
- Responsive design for mobile/tablet access

---

### Troubleshooting

| Issue | Solution |
|-------|----------|
| "Invalid access password" | Check the `MASTER_PASSWORD` variable in the HTML |
| Data not saving to Sheets | Verify the `APPS_SCRIPT_URL` is correct and the Apps Script is deployed |
| AI Assist not working | Ensure a valid OpenAI API key is entered |
| Form not loading in Google Sites | Ensure the hosting URL uses HTTPS |
| PDF export blocked | Allow pop-ups for the hosting domain |

---

### Support

For questions about this form, contact your Baker College IT department or the form administrator.
