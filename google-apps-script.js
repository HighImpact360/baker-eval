/**
 * Baker College Program Director Performance Evaluation
 * Google Apps Script Backend - v3
 * 
 * STRUCTURE:
 * - "Master Log" sheet: Summary of all evaluations (one row per code)
 * - Individual sheet per evaluation code (e.g., "BC-A7X9K2"): Full details
 * 
 * Each evaluation code gets its own sheet tab for easy tracking.
 * The Master Log provides an at-a-glance overview of all evaluations.
 */

// ==================== WEB APP HANDLERS ====================

// Temporary storage for chunks (uses CacheService)
function doGet(e) {
  var params = e.parameter || {};
  var action = params.action || '';
  
  // Handle payload-based requests (save/submit via GET)
  if (params.payload) {
    try {
      var decoded = decodeURIComponent(params.payload);
      var payload = JSON.parse(decoded);
      var payloadAction = payload.action || 'save';
      var data = payload.data || {};
      var submissionType = payload.submissionType || '';
      
      if (payloadAction === 'submit') {
        return submitEvaluation(data, submissionType);
      }
      if (payloadAction === 'save') {
        return saveProgress(data);
      }
    } catch (err) {
      return jsonResponse({ success: false, error: 'Payload parse error: ' + err.toString() });
    }
  }
  
  // Handle chunked data (for large payloads)
  if (action === 'saveChunk') {
    return saveChunk(params.code, params.chunk, params.total, params.payload);
  }
  if (action === 'assembleChunks') {
    return assembleChunks(params.code, params.submissionType || '');
  }
  
  // Handle load and check
  if (action === 'load') {
    return loadEvaluation(params.code);
  }
  if (action === 'check') {
    return checkCode(params.code);
  }
  
  return jsonResponse({ success: true, message: 'Baker College PD Evaluation API v3 running.' });
}

// ==================== CHUNKING SUPPORT ====================

function saveChunk(code, chunkIndex, totalChunks, payload) {
  var cache = CacheService.getScriptCache();
  var key = 'chunk_' + code + '_' + chunkIndex;
  cache.put(key, payload, 300); // Cache for 5 minutes
  cache.put('chunk_total_' + code, totalChunks, 300);
  return jsonResponse({ success: true, message: 'Chunk ' + chunkIndex + ' saved.' });
}

function assembleChunks(code, submissionType) {
  var cache = CacheService.getScriptCache();
  var total = parseInt(cache.get('chunk_total_' + code) || '0');
  var assembled = '';
  
  for (var i = 0; i < total; i++) {
    var key = 'chunk_' + code + '_' + i;
    var chunk = cache.get(key);
    if (chunk) {
      assembled += decodeURIComponent(chunk);
      cache.remove(key);
    }
  }
  cache.remove('chunk_total_' + code);
  
  try {
    var payload = JSON.parse(assembled);
    var data = payload.data || {};
    var payloadSubmissionType = payload.submissionType || submissionType;
    
    if (payload.action === 'submit') {
      return submitEvaluation(data, payloadSubmissionType);
    } else {
      return saveProgress(data);
    }
  } catch (err) {
    return jsonResponse({ success: false, error: 'Assembly error: ' + err.toString() });
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var action = payload.action || 'save';
    var data = payload.data || {};
    var submissionType = payload.submissionType || '';
    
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
  var evalCode = data.evalCode || '';
  if (!evalCode) return jsonResponse({ success: false, error: 'No evaluation code.' });
  
  var now = new Date().toISOString();
  
  // Update the individual evaluation sheet
  var evalSheet = getOrCreateEvalSheet(evalCode);
  writeDataToEvalSheet(evalSheet, data, submissionType, now);
  
  // Update the Master Log
  updateMasterLog(evalCode, data, submissionType, now);
  
  return jsonResponse({ success: true, message: submissionType + ' submitted successfully.', evalCode: evalCode });
}

// ==================== SAVE PROGRESS ====================

function saveProgress(data) {
  var evalCode = data.evalCode || '';
  if (!evalCode) return jsonResponse({ success: false, error: 'No evaluation code.' });
  
  // Update the individual evaluation sheet
  var evalSheet = getOrCreateEvalSheet(evalCode);
  writeDataToEvalSheet(evalSheet, data, '', '');
  
  // Update the Master Log (basic info only, no submission flags)
  updateMasterLog(evalCode, data, '', '');
  
  return jsonResponse({ success: true, message: 'Progress saved.', evalCode: evalCode });
}

// ==================== LOAD EVALUATION ====================

function loadEvaluation(code) {
  if (!code) return jsonResponse({ success: false, error: 'No code provided.' });
  
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var evalSheet = ss.getSheetByName(code);
  
  if (!evalSheet) return jsonResponse({ success: false, error: 'Evaluation not found.' });
  
  // Read all data from the evaluation sheet (key-value pairs in columns A and B)
  var lastRow = evalSheet.getLastRow();
  if (lastRow < 2) return jsonResponse({ success: true, formData: {} });
  
  var range = evalSheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var formData = {};
  for (var i = 0; i < range.length; i++) {
    var key = range[i][0];
    var val = range[i][1];
    if (key && val !== '' && val !== null && val !== undefined) {
      formData[key] = val.toString();
    }
  }
  
  return jsonResponse({ success: true, formData: formData });
}

// ==================== CHECK CODE ====================

function checkCode(code) {
  if (!code) return jsonResponse({ success: true, exists: false });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var evalSheet = ss.getSheetByName(code);
  return jsonResponse({ success: true, exists: evalSheet !== null });
}

// ==================== INDIVIDUAL EVALUATION SHEET ====================

function getOrCreateEvalSheet(evalCode) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(evalCode);
  
  if (!sheet) {
    sheet = ss.insertSheet(evalCode);
    // Set up header row
    sheet.getRange(1, 1).setValue('Field');
    sheet.getRange(1, 2).setValue('Value');
    sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
    sheet.getRange(1, 1, 1, 2).setBackground('#BE1E2D');
    sheet.getRange(1, 1, 1, 2).setFontColor('#FFFFFF');
    sheet.setColumnWidth(1, 250);
    sheet.setColumnWidth(2, 500);
    sheet.setFrozenRows(1);
  }
  
  return sheet;
}

function writeDataToEvalSheet(sheet, data, submissionType, timestamp) {
  // Build key-value pairs from data
  var fieldLabels = getFieldLabels();
  var fieldOrder = getFieldOrder();
  
  // Clear existing data (keep header)
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 2).clear();
  }
  
  // Write metadata first
  var row = 2;
  sheet.getRange(row, 1).setValue('Evaluation Code');
  sheet.getRange(row, 2).setValue(data.evalCode || '');
  row++;
  
  sheet.getRange(row, 1).setValue('Last Modified');
  sheet.getRange(row, 2).setValue(new Date().toISOString());
  row++;
  
  // Write submission status
  if (submissionType === 'pd' || data._pdSubmitted) {
    sheet.getRange(row, 1).setValue('PD Submitted');
    sheet.getRange(row, 2).setValue(timestamp || data._pdSubmittedAt || 'YES');
    row++;
  }
  if (submissionType === 'supervisor' || data._supSubmitted) {
    sheet.getRange(row, 1).setValue('Supervisor Submitted');
    sheet.getRange(row, 2).setValue(timestamp || data._supSubmittedAt || 'YES');
    row++;
  }
  if (submissionType === 'consensus' || data._consensusSubmitted) {
    sheet.getRange(row, 1).setValue('Consensus Submitted');
    sheet.getRange(row, 2).setValue(timestamp || data._consensusSubmittedAt || 'YES');
    row++;
  }
  
  // Add a separator
  sheet.getRange(row, 1).setValue('--- EVALUATION DATA ---');
  sheet.getRange(row, 1).setFontWeight('bold');
  sheet.getRange(row, 1).setBackground('#F3F4F6');
  sheet.getRange(row, 2).setBackground('#F3F4F6');
  row++;
  
  // Write all form fields in order
  for (var i = 0; i < fieldOrder.length; i++) {
    var key = fieldOrder[i];
    var val = data[key];
    if (val !== undefined && val !== null && val !== '') {
      var label = fieldLabels[key] || key;
      sheet.getRange(row, 1).setValue(label);
      sheet.getRange(row, 2).setValue(Array.isArray(val) ? val.join(', ') : val);
      row++;
    }
  }
  
  // Also write any fields not in fieldOrder (future-proofing)
  var keys = Object.keys(data);
  for (var k = 0; k < keys.length; k++) {
    var key = keys[k];
    if (key === 'evalCode' || key === 'role' || key === 'timestamp' || key.startsWith('_')) continue;
    if (fieldOrder.indexOf(key) >= 0) continue; // already written
    var val = data[key];
    if (val !== undefined && val !== null && val !== '') {
      var label = fieldLabels[key] || key;
      sheet.getRange(row, 1).setValue(label);
      sheet.getRange(row, 2).setValue(Array.isArray(val) ? val.join(', ') : val);
      row++;
    }
  }
  
  // Format section headers
  formatEvalSheet(sheet);
}

function formatEvalSheet(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  
  var fieldCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < fieldCol.length; i++) {
    var val = fieldCol[i][0];
    if (val && val.toString().startsWith('---')) {
      sheet.getRange(i + 2, 1, 1, 2).setFontWeight('bold');
      sheet.getRange(i + 2, 1, 1, 2).setBackground('#F3F4F6');
    }
  }
}

// ==================== MASTER LOG ====================

function updateMasterLog(evalCode, data, submissionType, timestamp) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var masterSheet = ss.getSheetByName('Master Log');
  
  if (!masterSheet) {
    masterSheet = ss.insertSheet('Master Log', 0); // First position
    var headers = [
      'Evaluation Code', 'Evaluatee/Program Director', 'Program', 
      'Evaluator/Dean/Supervisor', 'Evaluation Period', 'Date',
      'PD Submitted', 'PD Submitted At',
      'Supervisor Submitted', 'Supervisor Submitted At',
      'Consensus Submitted', 'Consensus Submitted At',
      'Last Modified', 'Status'
    ];
    masterSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    masterSheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    masterSheet.getRange(1, 1, 1, headers.length).setBackground('#BE1E2D');
    masterSheet.getRange(1, 1, 1, headers.length).setFontColor('#FFFFFF');
    masterSheet.setFrozenRows(1);
    masterSheet.setColumnWidth(1, 150);
    masterSheet.setColumnWidth(2, 200);
    masterSheet.setColumnWidth(3, 150);
    masterSheet.setColumnWidth(4, 200);
  }
  
  // Find or create row for this eval code
  var lastRow = masterSheet.getLastRow();
  var rowIndex = -1;
  if (lastRow > 1) {
    var codes = masterSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < codes.length; i++) {
      if (codes[i][0] === evalCode) {
        rowIndex = i + 2;
        break;
      }
    }
  }
  
  // Build row data
  var rowData;
  if (rowIndex > 0) {
    rowData = masterSheet.getRange(rowIndex, 1, 1, 14).getValues()[0];
  } else {
    rowData = ['', '', '', '', '', '', '', '', '', '', '', '', '', ''];
    rowIndex = lastRow + 1;
  }
  
  // Always update basic info
  rowData[0] = evalCode;
  rowData[1] = data.q2_evaluatee || rowData[1] || '';
  rowData[2] = data.q3_program || rowData[2] || '';
  rowData[3] = data.q4_evaluator || rowData[3] || '';
  rowData[4] = data.q5_period || rowData[4] || '';
  rowData[5] = data.q6_date || rowData[5] || '';
  
  // Update submission flags
  if (submissionType === 'pd') {
    rowData[6] = 'YES';
    rowData[7] = timestamp;
  }
  if (submissionType === 'supervisor') {
    rowData[8] = 'YES';
    rowData[9] = timestamp;
  }
  if (submissionType === 'consensus') {
    rowData[10] = 'YES';
    rowData[11] = timestamp;
  }
  
  // Last modified
  rowData[12] = new Date().toISOString();
  
  // Status calculation
  var pdDone = rowData[6] === 'YES';
  var supDone = rowData[8] === 'YES';
  var conDone = rowData[10] === 'YES';
  if (pdDone && supDone && conDone) {
    rowData[13] = 'COMPLETE';
  } else if (pdDone || supDone || conDone) {
    var parts = [];
    if (pdDone) parts.push('PD');
    if (supDone) parts.push('Sup');
    if (conDone) parts.push('Con');
    rowData[13] = 'PARTIAL (' + parts.join('+') + ')';
  } else {
    rowData[13] = 'IN PROGRESS';
  }
  
  // Write to master log
  masterSheet.getRange(rowIndex, 1, 1, 14).setValues([rowData]);
}

// ==================== FIELD LABELS & ORDER ====================

function getFieldLabels() {
  return {
    'q1_email': 'Email Address',
    'q2_evaluatee': 'Evaluatee/Program Director',
    'q3_program': 'Program',
    'q4_evaluator': 'Evaluator/Dean/Supervisor',
    'q5_period': 'Evaluation Period',
    'q6_date': 'Date',
    'q7_leadership_pd_score': 'Leadership - Self Score',
    'q8_leadership_pd_text': 'Leadership - Self Assessment',
    'q9_leadership_sup_score': 'Leadership - Supervisor Score',
    'q10_leadership_sup_text': 'Leadership - Supervisor Comments',
    'q11_quality_pd_score': 'Program Quality - Self Score',
    'q12_quality_pd_text': 'Program Quality - Self Assessment',
    'q13_quality_sup_score': 'Program Quality - Supervisor Score',
    'q14_quality_sup_text': 'Program Quality - Supervisor Comments',
    'q15_faculty_pd_score': 'Faculty Support - Self Score',
    'q16_faculty_pd_text': 'Faculty Support - Self Assessment',
    'q17_faculty_sup_score': 'Faculty Support - Supervisor Score',
    'q18_faculty_sup_text': 'Faculty Support - Supervisor Comments',
    'q19_student_pd_score': 'Student Success - Self Score',
    'q20_student_pd_text': 'Student Success - Self Assessment',
    'q21_student_sup_score': 'Student Success - Supervisor Score',
    'q22_student_sup_text': 'Student Success - Supervisor Comments',
    'q23_ops_pd_score': 'Operations - Self Score',
    'q24_ops_pd_text': 'Operations - Self Assessment',
    'q25_ops_sup_score': 'Operations - Supervisor Score',
    'q26_ops_sup_text': 'Operations - Supervisor Comments',
    'q27_collab_pd_score': 'Collaboration - Self Score',
    'q28_collab_pd_text': 'Collaboration - Self Assessment',
    'q29_collab_sup_score': 'Collaboration - Supervisor Score',
    'q30_collab_sup_text': 'Collaboration - Supervisor Comments',
    'q31_profdev_pd_score': 'Professional Development - Self Score',
    'q32_profdev_pd_text': 'Professional Development - Self Assessment',
    'q33_profdev_sup_score': 'Professional Development - Supervisor Score',
    'q34_profdev_sup_text': 'Professional Development - Supervisor Comments',
    'q35_teaching_yn': 'Has the Program Director Taught?',
    'q36_teaching_pd_score': 'Teaching Overall - Self Score',
    'q37_teaching_pd_text': 'Teaching Overall - Self Assessment',
    'q38_teaching_sup_score': 'Teaching Overall - Supervisor Score',
    'q39_teaching_sup_text': 'Teaching Overall - Supervisor Comments',
    'q_teach_plan_pd': 'Teaching: Planning & Preparation - Self Score',
    'q_teach_plan_pd_text': 'Teaching: Planning & Preparation - Self Assessment',
    'q_teach_plan_sup': 'Teaching: Planning & Preparation - Supervisor Score',
    'q_teach_expert_pd': 'Teaching: Professional Expertise - Self Score',
    'q_teach_expert_pd_text': 'Teaching: Professional Expertise - Self Assessment',
    'q_teach_expert_sup': 'Teaching: Professional Expertise - Supervisor Score',
    'q_teach_environ_pd': 'Teaching: Learning Environment - Self Score',
    'q_teach_environ_pd_text': 'Teaching: Learning Environment - Self Assessment',
    'q_teach_environ_sup': 'Teaching: Learning Environment - Supervisor Score',
    'q_teach_facilit_pd': 'Teaching: Learning Facilitation - Self Score',
    'q_teach_facilit_pd_text': 'Teaching: Learning Facilitation - Self Assessment',
    'q_teach_facilit_sup': 'Teaching: Learning Facilitation - Supervisor Score',
    'q_teach_sup_comments': 'Teaching - Supervisor Overall Comments',
    'q40_goals_pd_score': 'Program Goals - Self Score',
    'q41_goals_pd_text': 'Program Goals - Self Assessment',
    'q42_goals_sup_score': 'Program Goals - Supervisor Score',
    'q43_goals_sup_text': 'Program Goals - Supervisor Comments',
    'q44_overall_pd_score': 'Overall Summary - Self Score',
    'q45_overall_pd_text': 'Overall Summary - Self Assessment',
    'q46_overall_sup_score': 'Overall Summary - Supervisor Score',
    'q47_overall_sup_text': 'Overall Summary - Supervisor Comments',
    'q48_strengths': 'PD Next Steps - Strengths',
    'q49_growth': 'PD Next Steps - Growth Areas',
    'q50_actions': 'PD Next Steps - Action Steps',
    'q51_target_date': 'PD Next Steps - Target Date',
    'q52_sup_strengths': 'Supervisor Next Steps - Strengths',
    'q53_sup_growth': 'Supervisor Next Steps - Growth Areas',
    'q54_sup_actions': 'Supervisor Next Steps - Action Steps',
    'q55_sup_target_date': 'Supervisor Next Steps - Target Date',
    'q56_meeting_date': 'Consensus Meeting - Date',
    'q57_attendees': 'Consensus Meeting - Attendees',
    'q58_discussion': 'Consensus Meeting - Discussion Points',
    'q59_agreed_goals': 'Consensus Meeting - Agreed Goals & Actions',
    'q60_pd_signature': 'PD Signature (Typed)',
    'q61_pd_sign_date': 'PD Signature Date',
    'q62_sup_signature': 'Supervisor Signature (Typed)',
    'q63_sup_sign_date': 'Supervisor Signature Date'
  };
}

function getFieldOrder() {
  return [
    'q1_email', 'q2_evaluatee', 'q3_program', 'q4_evaluator', 'q5_period', 'q6_date',
    'q7_leadership_pd_score', 'q8_leadership_pd_text', 'q9_leadership_sup_score', 'q10_leadership_sup_text',
    'q11_quality_pd_score', 'q12_quality_pd_text', 'q13_quality_sup_score', 'q14_quality_sup_text',
    'q15_faculty_pd_score', 'q16_faculty_pd_text', 'q17_faculty_sup_score', 'q18_faculty_sup_text',
    'q19_student_pd_score', 'q20_student_pd_text', 'q21_student_sup_score', 'q22_student_sup_text',
    'q23_ops_pd_score', 'q24_ops_pd_text', 'q25_ops_sup_score', 'q26_ops_sup_text',
    'q27_collab_pd_score', 'q28_collab_pd_text', 'q29_collab_sup_score', 'q30_collab_sup_text',
    'q31_profdev_pd_score', 'q32_profdev_pd_text', 'q33_profdev_sup_score', 'q34_profdev_sup_text',
    'q35_teaching_yn',
    'q36_teaching_pd_score', 'q37_teaching_pd_text', 'q38_teaching_sup_score', 'q39_teaching_sup_text',
    'q_teach_plan_pd', 'q_teach_plan_pd_text', 'q_teach_plan_sup',
    'q_teach_expert_pd', 'q_teach_expert_pd_text', 'q_teach_expert_sup',
    'q_teach_environ_pd', 'q_teach_environ_pd_text', 'q_teach_environ_sup',
    'q_teach_facilit_pd', 'q_teach_facilit_pd_text', 'q_teach_facilit_sup',
    'q_teach_sup_comments',
    'q40_goals_pd_score', 'q41_goals_pd_text', 'q42_goals_sup_score', 'q43_goals_sup_text',
    'q44_overall_pd_score', 'q45_overall_pd_text', 'q46_overall_sup_score', 'q47_overall_sup_text',
    'q48_strengths', 'q49_growth', 'q50_actions', 'q51_target_date',
    'q52_sup_strengths', 'q53_sup_growth', 'q54_sup_actions', 'q55_sup_target_date',
    'q56_meeting_date', 'q57_attendees', 'q58_discussion', 'q59_agreed_goals',
    'q60_pd_signature', 'q61_pd_sign_date', 'q62_sup_signature', 'q63_sup_sign_date'
  ];
}

// ==================== HELPER ====================

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ==================== TEST (Run manually to verify setup) ====================

function testSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Logger.log('Spreadsheet: ' + ss.getName());
  Logger.log('Testing Master Log creation...');
  updateMasterLog('TEST-CODE', { q2_evaluatee: 'Test User', q3_program: 'Test Program' }, '', '');
  Logger.log('Master Log created/updated successfully.');
  Logger.log('Testing individual sheet creation...');
  var evalSheet = getOrCreateEvalSheet('TEST-CODE');
  Logger.log('Individual sheet created: ' + evalSheet.getName());
  Logger.log('Setup test complete! You can delete the "TEST-CODE" sheet and its Master Log row.');
}
