# Baker College Evaluation Form: Google Sheets Setup Guide

This guide will walk you through setting up the Google Apps Script backend. This script connects your HTML form to Google Sheets so that all evaluation data is securely saved.

The new script creates a **Master Log** sheet to track all evaluations at a glance, and automatically creates a **separate, dedicated sheet tab** for each evaluation code (e.g., "BC-A7X9K2").

---

## Step 1: Prepare Your Google Sheet

1. Go to [Google Sheets](https://sheets.google.com) and create a **Blank spreadsheet**.
2. Name the spreadsheet something clear, like **"Baker College PD Evaluations 2026"**.
3. Leave this browser tab open.

---

## Step 2: Open the Apps Script Editor

1. In your Google Sheet, look at the top menu bar.
2. Click on **Extensions**.
3. From the dropdown menu, click **Apps Script**.
4. A new browser tab will open showing the Apps Script editor. You will see a file named `Code.gs` with a small block of default code.

---

## Step 3: Paste the Custom Code

1. In the Apps Script editor, **delete all the default code** in the `Code.gs` file. The editor should be completely empty.
2. Open the `google-apps-script.js` file provided in your download folder.
3. **Copy the entire contents** of that file.
4. **Paste** the copied code into the empty `Code.gs` editor.
5. Click the **Save** icon (it looks like a floppy disk) at the top of the editor, or press `Ctrl+S` (Windows) / `Cmd+S` (Mac).
6. At the top left, click on "Untitled project" and rename it to **"Baker Eval Backend"**.

---

## Step 4: Deploy as a Web App

1. In the top right corner of the Apps Script editor, click the blue **Deploy** button.
2. Select **New deployment** from the dropdown menu.
3. In the dialog box that appears, click the **gear icon** next to "Select type".
4. Check the box for **Web app**.
5. Fill out the configuration form exactly as follows:
   * **Description:** `Baker Eval API v3`
   * **Execute as:** `Me` (This ensures the script runs under your Google account and saves to your sheet).
   * **Who has access:** `Anyone` (This is critical. If not set to "Anyone", the form will be blocked from saving data).
6. Click the blue **Deploy** button at the bottom right.

---

## Step 5: Authorize the Script

1. After clicking Deploy, Google will ask you to authorize the script. Click **Authorize access**.
2. Select your Google account from the list.
3. You will likely see a warning screen saying "Google hasn't verified this app".
4. Click the small **Advanced** link at the bottom of the warning.
5. Click the link that says **Go to Baker Eval Backend (unsafe)**.
6. Scroll down and click **Allow** to grant the script permission to edit your Google Sheet.

---

## Step 6: Copy the Web App URL

1. Once authorization is complete, the deployment dialog will update.
2. You will see a section labeled **Web app** with a long URL underneath it (it starts with `https://script.google.com/macros/s/...`).
3. Click the **Copy** button below the URL.
4. Keep this URL safe—you will need it if you ever host the HTML form yourself. *(Note: If I am deploying the form to GitHub Pages for you, I have already embedded this URL in the code).*

---

## Step 7: Verify the Setup

1. Go back to your original Google Sheet tab.
2. You don't need to manually create any tabs or columns. The script handles everything automatically.
3. To test it, open your live evaluation form (e.g., the GitHub Pages link).
4. Log in as a Program Director, fill out a few fields, and click **Save Progress**.
5. Check your Google Sheet. You should instantly see two new tabs created:
   * **Master Log:** Showing the evaluation code and its "IN PROGRESS" status.
   * **A specific tab (e.g., "BC-XXXXXX"):** Containing all the data you just saved.

---

## How to Update the Script in the Future

If you ever need to change the code in the Apps Script editor:
1. Make your changes and click **Save**.
2. You **MUST** redeploy for the changes to take effect.
3. Click **Deploy** → **Manage deployments**.
4. Click the **pencil (edit) icon** next to your active deployment.
5. Under the "Version" dropdown, select **New version**.
6. Click **Deploy**. (The URL will remain the same).
