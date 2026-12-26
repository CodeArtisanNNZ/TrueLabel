/* Feature F24: Browser-only photo preview, OCR request feedback and explicit label review. */
(function () {
  'use strict';

  const page = document.getElementById('label-ocr-page');
  if (!page) return;

  const byId = (id) => document.getElementById(id);
  const toggle = (element, visible) => element?.classList.toggle('hidden', !visible);

  const elements = {
    photoControls: byId('label-photo-controls'),
    photoEmpty: byId('label-photo-empty'),
    photoPreview: byId('label-photo-preview'),
    photoMeta: byId('label-photo-meta'),
    cameraButton: byId('label-take-photo'),
    uploadButton: byId('label-upload-photo'),
    uploadPhotoLabel: byId('label-upload-photo-label'),
    cameraInput: byId('label-camera-input'),
    fileInput: byId('label-file-input'),
    extractButton: byId('label-extract'),
    removeButton: byId('label-remove-photo'),
    uploadStatus: byId('label-upload-status'),
    uploadError: byId('label-upload-error'),
    manualEntry: byId('label-manual-entry'),
    confidencePanel: byId('label-confidence-panel'),
    confidenceValue: byId('label-confidence-value'),
    confidenceState: byId('label-confidence-state'),
    confidenceProgress: byId('label-confidence-progress'),
    reviewWarning: byId('label-review-warning'),
    reviewForm: byId('label-confirm-form'),
    reviewText: byId('label-review-text'),
    clearButton: byId('label-clear-text'),
    confirmed: byId('label-confirmed'),
    submitButton: byId('label-confirm-submit'),
  };

  const bytesPerKilobyte = 1024;
  const maxBytes = Number(page.dataset.maxFileMb) * bytesPerKilobyte ** 2;
  const acceptedTypes = ['image/jpeg', 'image/png'];
  const validStatuses = ['ready', 'low-confidence', 'manual'];
  let selectedFile = null;
  let previewUrl = null;
  let activeRequest = null;
  let hasAttemptedExtraction = false;

  function setMessage(element, message) {
    element.textContent = message;
    toggle(element, Boolean(message));
  }

  // Client checks improve feedback; the NestJS server independently validates file bytes.
  function validatePhoto(file) {
    if (!file || file.size === 0) return 'Choose a non-empty JPEG or PNG image.';
    if (file.type && !acceptedTypes.includes(file.type)) return 'Only JPEG and PNG images are supported.';
    if (file.size > maxBytes) return 'The photo is too large. Choose a smaller image.';
    return '';
  }

  function extractButtonLabel(busy) {
    if (busy) return 'Reading text…';
    return hasAttemptedExtraction ? 'Retry extraction' : 'Extract text';
  }

  function updatePhotoControls() {
    if (!elements.photoControls) return;
    const busy = Boolean(activeRequest);
    elements.photoControls.disabled = busy;
    elements.extractButton.disabled = busy || !selectedFile;
    elements.removeButton.disabled = busy || !selectedFile;
    elements.extractButton.textContent = extractButtonLabel(busy);
    elements.uploadPhotoLabel.textContent = selectedFile ? 'Replace image' : 'Upload image';
    elements.photoControls.setAttribute('aria-busy', String(busy));
  }

  function releasePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    elements.photoPreview?.removeAttribute('src');
  }

  function removePhoto() {
    releasePreview();
    selectedFile = null;
    hasAttemptedExtraction = false;
    elements.cameraInput.value = '';
    elements.fileInput.value = '';
    setMessage(elements.photoMeta, '');
    toggle(elements.photoPreview, false);
    toggle(elements.photoEmpty, true);
    setMessage(elements.uploadError, '');
    setMessage(elements.uploadStatus, '');
    updatePhotoControls();
  }

  function selectPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow choosing the same file again.
    if (!file) return; // A cancelled picker leaves the previous photo unchanged.

    const problem = validatePhoto(file);
    if (problem) {
      setMessage(elements.uploadError, problem);
      return;
    }
    releasePreview();
    selectedFile = file;
    hasAttemptedExtraction = false;
    hideConfidence();
    resetConfirmation();
    previewUrl = URL.createObjectURL(file);
    elements.photoPreview.src = previewUrl;
    toggle(elements.photoPreview, true);
    toggle(elements.photoEmpty, false);
    setMessage(elements.photoMeta, file.name + ' (' + Math.ceil(file.size / bytesPerKilobyte) + ' KB)');
    setMessage(elements.uploadError, '');
    setMessage(elements.uploadStatus, '');
    updatePhotoControls();
  }

  function setReviewBusy(busy) {
    elements.reviewText.readOnly = busy;
    elements.clearButton.disabled = busy;
    elements.confirmed.disabled = busy;
    elements.submitButton.disabled = busy;
  }

  function resetConfirmation() {
    elements.confirmed.checked = false;
  }

  function hideConfidence() {
    toggle(elements.confidencePanel, false);
    setMessage(elements.reviewWarning, '');
  }

  function cancelExtraction() {
    if (activeRequest) {
      const cancelledRequest = activeRequest;
      activeRequest = null; // Ignore any late response, even if the server finishes.
      cancelledRequest.abort();
    }
    updatePhotoControls();
    setReviewBusy(false);
  }

  function focusManualEntry(event) {
    event.preventDefault();
    cancelExtraction();
    setMessage(elements.uploadStatus, '');
    hideConfidence();
    resetConfirmation();
    elements.reviewText.focus();
  }

  // Check the integration contract before inserting service output into the editor.
  function isValidExtraction(result) {
    if (!result || !validStatuses.includes(result.status)) return false;
    if (typeof result.text !== 'string' || result.text.length > elements.reviewText.maxLength) return false;
    if (typeof result.message !== 'string' || typeof result.reviewToken !== 'string' || !result.reviewToken) return false;
    if (result.status === 'manual') return result.confidence === null;
    return typeof result.confidence === 'number' && Number.isFinite(result.confidence) &&
      result.confidence >= 0 && result.confidence <= 100 && Boolean(result.text.trim());
  }

  function errorMessage(response) {
    if (response.status === 401 || response.status === 403) {
      return 'Your session or security token needs refreshing. Copy your text and reload before confirming.';
    }
    if (response.status === 413) return 'The image exceeds the upload limit. Choose a smaller photo or enter text manually.';
    if (response.status === 400 || response.status === 415 || response.status === 422) {
      return 'The selected photo could not be read. Choose a valid JPEG or PNG, or enter text manually.';
    }
    if (response.status === 429) return 'Too many extraction attempts. Wait a moment or enter the label manually.';
    return 'Text extraction is unavailable right now. Retry or enter the label manually.';
  }

  function applyExtraction(result) {
    elements.reviewForm.elements.reviewToken.value = result.reviewToken;
    resetConfirmation();
    hideConfidence();

    if (result.status === 'manual') {
      // Do not discard text the user already typed when OCR cannot read the image.
      setMessage(elements.reviewWarning, result.message);
      return;
    }
    // Treat service output as plain user-editable text, never as markup.
    elements.reviewText.value = result.text;
    elements.confidenceValue.textContent = 'OCR confidence: ' + result.confidence.toFixed(1) + '%';
    elements.confidenceState.textContent = result.status === 'low-confidence' ? 'Needs careful correction' : 'Review still required';
    elements.confidenceProgress.value = result.confidence;
    toggle(elements.confidencePanel, true);
    if (result.status === 'low-confidence') setMessage(elements.reviewWarning, result.message);
  }

  function showExtractionError(message) {
    setMessage(elements.uploadStatus, '');
    setMessage(elements.uploadError, message);
  }

  function beginExtraction() {
    const request = new AbortController();
    activeRequest = request;
    hasAttemptedExtraction = true;
    resetConfirmation();
    hideConfidence();
    setReviewBusy(true);
    updatePhotoControls();
    setMessage(elements.uploadError, '');
    setMessage(elements.uploadStatus, 'Reading the text on your label…');
    return request;
  }

  function requestExtraction(file, signal) {
    const formData = new FormData();
    formData.append('image', file);
    const csrfToken = elements.reviewForm.elements._csrf.value;
    return fetch('/catalog/label-ocr/extract', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-CSRF-Token': csrfToken },
      body: formData,
      signal,
    });
  }

  async function handleExtractionResponse(response, request) {
    if (activeRequest !== request) return;
    if (!response.ok) {
      showExtractionError(errorMessage(response));
      return;
    }
    const result = await response.json();
    if (activeRequest !== request) return;
    if (!isValidExtraction(result)) {
      showExtractionError('The extraction response was incomplete. Retry or enter text manually.');
      return;
    }
    applyExtraction(result);
    setMessage(elements.uploadStatus, result.status === 'manual' ? '' : 'Text extracted. Review it before confirming.');
    elements.reviewText.focus();
  }

  function finishExtraction(request) {
    if (activeRequest !== request) return;
    activeRequest = null;
    setReviewBusy(false);
    updatePhotoControls();
  }

  async function extractPhotoText() {
    if (!selectedFile || activeRequest) return;
    const request = beginExtraction();
    try {
      const response = await requestExtraction(selectedFile, request.signal);
      await handleExtractionResponse(response, request);
    } catch {
      if (activeRequest === request) showExtractionError('Text extraction is unavailable. Retry or enter the label manually.');
    } finally {
      finishExtraction(request);
    }
  }

  function initializePhotoControls() {
    if (!elements.photoControls) return;
    elements.cameraButton.addEventListener('click', () => elements.cameraInput.click());
    elements.uploadButton.addEventListener('click', () => elements.fileInput.click());
    elements.cameraInput.addEventListener('change', selectPhoto);
    elements.fileInput.addEventListener('change', selectPhoto);
    elements.removeButton.addEventListener('click', removePhoto);
    elements.extractButton.addEventListener('click', extractPhotoText);
    elements.photoPreview.addEventListener('error', function () {
      if (!selectedFile) return;
      toggle(elements.photoPreview, false);
      toggle(elements.photoEmpty, true);
      setMessage(elements.uploadError, 'Preview unavailable. Choose another photo or enter the text manually.');
    });
    updatePhotoControls();
  }

  elements.manualEntry.addEventListener('click', focusManualEntry);
  elements.reviewText.addEventListener('input', resetConfirmation);
  elements.clearButton.addEventListener('click', function () {
    elements.reviewText.value = '';
    hideConfidence();
    resetConfirmation();
    elements.reviewText.focus();
  });
  toggle(elements.clearButton, true);
  initializePhotoControls();

  // The image object is temporary; drop it and stop outstanding requests on navigation.
  window.addEventListener('pagehide', function () {
    cancelExtraction();
    if (elements.photoControls) removePhoto();
  });
})();
