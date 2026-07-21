/**
 * Baker College Program Director Performance Evaluation
 * Google Apps Script Backend - v2
 * 
 * Handles THREE submission types (PD, Supervisor, Consensus)
 * All stored in a single Google Sheet row per evaluation code.
 * 
 * SETUP INSTRUCTIONS:
 * 1. Open your Google Sheet → Extensions → Apps Script
 * 2. Delete everything in Code.gs and paste this entire file
 * 3. Click Save (floppy disk icon)
 * 4. Click Deploy → New deployment → Web App
 * 5. Execute as: Me | Who has access: Anyone
 * 6. Click Deploy, authorize when prompted
 * 7. Copy the Web App URL - it's already in your form
 */

// ==================== CONFIGURATION ====================
const SHEET_NAME = 'Evaluations';

// ==================== WEB APP HANDLERS ====================

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || '';
  
  if (action === 'load') {
    return loadEvaluation(e.parameter.code);
  }
  if (action === 'check') {
    return checkCode(e.parameter.code);
  }
  
  return jsonResponse({ success: true, message: 'Baker College PD Evaluation API v2 running.' });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action || 'save';
    const data = payload.data || {};
    const submissionType = payload.submissionType || '';
    
    if (action === 'submit') {
      return submitEvaluation(data, submissionType);
    }
    if (action === 'save') {
      return saveProgress(data);
    }
    
    return jsonResponse({ success: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

// ==================== SUBMIT (Section-Specific) ====================

function submitEvaluation(data, submissionType) {
  var sheet = getOrCreateSheet();
  var headers = getHeaders();
  var evalCode = data.evalCode || '';
  
  if (!evalCode) return jsonResponse({ success: false, error: 'No evaluation code.' });
  
  var rowIndex = findRowByCode(sheet, evalCode);
  var rowData;
  
  if (rowIndex > 0) {
    rowData = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
  } else {
    rowData = newEmptyRow(headers.length);
    rowData[0] = evalCode;
  }
  
  // Mark submission timestamp and flag
  var now = new Date().toISOString();
  if (submissionType === 'pd') {
    rowData[headers.indexOf('pdSubmittedAt')] = now;
    rowData[headers.indexOf('pdSubmitted')] = 'YES';
  } else if (submissionType === 'supervisor') {
    rowData[headers.indexOf('supSubmittedAt')] = now;
    rowData[headers.indexOf('supSubmitted')] = 'YES';
  } else if (submissionType === 'consensus') {
    rowData[headers.indexOf('consensusSubmittedAt')] = now;
    rowData[headers.indexOf('consensusSubmitted')] = 'YES';
  }
  
  // Map data fields to row
  var keys = Object.keys(data);
  for (var k = 0; k < keys.length; k++) {
    var key = keys[k];
    if (key === 'evalCode' || key === 'submissionType' || key === 'timestamp' || key === 'role') continue;
    var colIndex = headers.indexOf(key);
    if (colIndex >= 0) {
      var val = data[key];
      rowData[colIndex] = Array.isArray(val) ? val.join(', ') : (val || '');
    }
  }
  
  // Write
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  
  return jsonResponse({ success: true, message: submissionType + ' submitted.', evalCode: evalCode });
}

// ==================== SAVE PROGRESS (Auto-save / Manual Save) ====================

function saveProgress(data) {
  var sheet = getOrCreateSheet();
  var headers = getHeaders();
  var evalCode = data.evalCode || '';
  
  if (!evalCode) return jsonResponse({ success: false, error: 'No evaluation code.' });
  
  var rowIndex = findRowByCode(sheet, evalCode);
  var rowData;
  
  if (rowIndex > 0) {
    rowData = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
  } else {
    rowData = newEmptyRow(headers.length);
    rowData[0] = evalCode;
  }
  
  // Map fields but preserve submission flags
  var protectedCols = ['pdSubmitted','supSubmitted','consensusSubmitted','pdSubmittedAt','supSubmittedAt','consensusSubmittedAt'];
  var keys = Object.keys(data);
  for (var k = 0; k < keys.length; k++) {
    var key = keys[k];
    if (key === 'evalCode' || key === 'role' || key === 'timestamp') continue;
    if (protectedCols.indexOf(key) >= 0) continue;
    var colIndex = headers.indexOf(key);
    if (colIndex >= 0) {
      var val = data[key];
      rowData[colIndex] = Array.isArray(val) ? val.join(', ') : (val || '');
    }
  }
  
  // Update lastModified
  var lmIdx = headers.indexOf('lastModified');
  if (lmIdx >= 0) rowData[lmIdx] = new Date().toISOString();
  
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  
  return jsonResponse({ success: true, message: 'Saved.', evalCode: evalCode });
}

// ==================== LOAD EVALUATION ====================

function loadEvaluation(code) {
  if (!code) return jsonResponse({ success: false, error: 'No code.' });
  
  var sheet = getOrCreateSheet();
  var headers = getHeaders();
  var rowIndex = findRowByCode(sheet, code);
  
  if (rowIndex <= 0) return jsonResponse({ success: false, error: 'Not found.' });
  
  var rowData = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
  var formData = {};
  for (var i = 0; i < headers.length; i++) {
    if (rowData[i] !== '' && rowData[i] !== null && rowData[i] !== undefined) {
      formData[headers[i]] = rowData[i].toString();
    }
  }
  
  return jsonResponse({ success: true, formData: formData });
}

// ==================== CHECK CODE ====================

function checkCode(code) {
  if (!code) return jsonResponse({ success: true, exists: false });
  var sheet = getOrCreateSheet();
  var rowIndex = findRowByCode(sheet, code);
  return jsonResponse({ success: true, exists: rowIndex > 0 });
}

// ==================== HEADERS ====================

function getHeaders() {
  return [
    // Meta
    'evalCode', 'lastModified',
    'pdSubmittedAt', 'supSubmittedAt', 'consensusSubmittedAt',
    'pdSubmitted', 'supSubmitted', 'consensusSubmitted',
    // General Information
    'q1_email', 'q2_evaluatee', 'q3_program', 'q4_evaluator', 'q5_period', 'q6_date',
    // Leadership
    'q7_leadership_pd_score', 'q8_leadership_pd_text',
    'q9_leadership_sup_score', 'q10_leadership_sup_text',
    // Quality
    'q11_quality_pd_score', 'q12_quality_pd_text',
    'q13_quality_sup_score', 'q14_quality_sup_text',
    // Faculty
    'q15_faculty_pd_score', 'q16_faculty_pd_text',
    'q17_faculty_sup_score', 'q18_faculty_sup_text',
    // Students
    'q19_student_pd_score', 'q20_student_pd_text',
    'q21_student_sup_score', 'q22_student_sup_text',
    // Operations
    'q23_ops_pd_score', 'q24_ops_pd_text',
    'q25_ops_sup_score', 'q26_ops_sup_text',
    // Collaboration
    'q27_collab_pd_score', 'q28_collab_pd_text',
    'q29_collab_sup_score', 'q30_collab_sup_text',
    // Professional Development
    'q31_profdev_pd_score', 'q32_profdev_pd_text',
    'q33_profdev_sup_score', 'q34_profdev_sup_text',
    // Teaching
    'q35_teaching_yn',
    'q36_teaching_pd_score', 'q37_teaching_pd_text',
    'q38_teaching_sup_score', 'q39_teaching_sup_text',
    // Teaching Sub-Areas
    'q_teach_plan_pd', 'q_teach_plan_pd_text', 'q_teach_plan_sup',
    'q_teach_expert_pd', 'q_teach_expert_pd_text', 'q_teach_expert_sup',
    'q_teach_environ_pd', 'q_teach_environ_pd_text', 'q_teach_environ_sup',
    'q_teach_facilit_pd', 'q_teach_facilit_pd_text', 'q_teach_facilit_sup',
    'q_teach_sup_comments',
    // Goals
    'q40_goals_pd_score', 'q41_goals_pd_text',
    'q42_goals_sup_score', 'q43_goals_sup_text',
    // Overall Summary
    'q44_overall_pd_score', 'q45_overall_pd_text',
    'q46_overall_sup_score', 'q47_overall_sup_text',
    // Next Steps - PD
    'q48_strengths', 'q49_growth', 'q50_actions', 'q51_target_date',
    // Next Steps - Supervisor
    'q52_sup_strengths', 'q53_sup_growth', 'q54_sup_actions', 'q55_sup_target_date',
    // Consensus Meeting
    'q56_meeting_date', 'q57_attendees', 'q58_discussion', 'q59_agreed_goals',
    // Agreement/Signatures
    'q60_pd_signature', 'q61_pd_sign_date',
    'q62_sup_signature', 'q63_sup_sign_date'
  ];
}

// ==================== HELPERS ====================

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    var headers = getHeaders();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findRowByCode(sheet, code) {
  if (!code) return -1;
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var codes = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) {
    if (codes[i][0] === code) return i + 2;
  }
  return -1;
}

function newEmptyRow(len) {
  var arr = [];
  for (var i = 0; i < len; i++) arr.push('');
  return arr;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ==================== TEST ====================
// Run manually to verify setup
function testSetup() {
  var sheet = getOrCreateSheet();
  Logger.log('Sheet ready: ' + sheet.getName() + ' with ' + getHeaders().length + ' columns.');
}
