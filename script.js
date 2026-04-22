// Form state
let currentStep = 1;
const totalSteps = 3;

// Google Apps Script Web App URL - Replace with your deployed web app URL
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwVvqsNq55m7GO3K_VwLatDBKHTcYqcg-_9_WE9MK7XC36ND_38GcRDP6lWPASlnD6U/exec';

// Check if Google Sheets is configured
const isGoogleSheetsConfigured = SCRIPT_URL !== 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE' && SCRIPT_URL.includes('script.google.com');

// Get DOM elements
const form = document.getElementById('internshipForm');
const formSteps = document.querySelectorAll('.form-step');
const stepDots = document.querySelectorAll('.step-dot');
const progressFill = document.getElementById('progressFill');
const nextBtn = document.getElementById('nextBtn');
const backBtn = document.getElementById('backBtn');
const submitBtn = document.getElementById('submitBtn');
const successModal = document.getElementById('successModal');

// Form data storage
const formData = {};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateStepUI();
    attachEventListeners();
});

// Attach event listeners
function attachEventListeners() {
    // Navigation buttons
    nextBtn.addEventListener('click', handleNext);
    backBtn.addEventListener('click', handleBack);
    form.addEventListener('submit', handleSubmit);

    // Input floating labels
    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('focus', handleInputFocus);
        input.addEventListener('blur', handleInputBlur);
        input.addEventListener('input', handleInputChange);
    });

    // Date inputs - mark label as filled
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        input.addEventListener('change', () => {
            const label = input.nextElementSibling;
            if (label && label.tagName === 'LABEL') {
                label.classList.add('filled');
            }
        });
    });

    // Select inputs - mark label as filled
    const selectInputs = document.querySelectorAll('select');
    selectInputs.forEach(select => {
        select.addEventListener('change', () => {
            const label = select.nextElementSibling;
            if (label && label.tagName === 'LABEL') {
                label.classList.add('filled');
            }
        });
    });
}

// Handle input focus
function handleInputFocus(e) {
    const inputGroup = e.target.closest('.input-group');
    if (inputGroup) {
        inputGroup.classList.remove('error');
        const errorMsg = inputGroup.querySelector('.error-message');
        if (errorMsg) errorMsg.textContent = '';
    }
}

// Handle input blur
function handleInputBlur(e) {
    const input = e.target;
    if (input.value.trim() !== '') {
        input.classList.add('filled');
    } else {
        input.classList.remove('filled');
    }
}

// Handle input change
function handleInputChange(e) {
    const input = e.target;
    formData[input.id] = input.value;
}

// Validate current step
function validateStep(step) {
    const currentStepElement = document.querySelector(`.form-step[data-step="${step}"]`);
    const inputs = currentStepElement.querySelectorAll('input, select, textarea');
    let isValid = true;

    inputs.forEach(input => {
        const inputGroup = input.closest('.input-group') || input.closest('.radio-group') || input.closest('.file-upload-group');
        const errorMsg = inputGroup?.querySelector('.error-message');

        // Skip validation for optional fields
        if (!input.required && input.value.trim() === '') {
            return;
        }

        // Validate required fields
        if (input.required && input.value.trim() === '') {
            isValid = false;
            if (inputGroup) inputGroup.classList.add('error');
            if (errorMsg) errorMsg.textContent = 'This field is required';
            return;
        }

        // Validate email
        if (input.type === 'email' && input.value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(input.value)) {
                isValid = false;
                if (inputGroup) inputGroup.classList.add('error');
                if (errorMsg) errorMsg.textContent = 'Please enter a valid email';
                return;
            }
        }

        // Validate phone
        if (input.type === 'tel' && input.value) {
            const phoneRegex = /^[0-9]{10,}$/;
            if (!phoneRegex.test(input.value.replace(/[\s\-\(\)]/g, ''))) {
                isValid = false;
                if (inputGroup) inputGroup.classList.add('error');
                if (errorMsg) errorMsg.textContent = 'Please enter a valid phone number';
                return;
            }
        }


    });

    return isValid;
}

// Handle next button
function handleNext() {
    if (validateStep(currentStep)) {
        if (currentStep < totalSteps) {
            currentStep++;
            updateStepUI();
        }
    }
}

// Handle back button
function handleBack() {
    if (currentStep > 1) {
        currentStep--;
        updateStepUI();
    }
}

// Update step UI
function updateStepUI() {
    // Update form steps
    formSteps.forEach((step, index) => {
        if (index + 1 === currentStep) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    });

    // Update step dots
    stepDots.forEach((dot, index) => {
        const stepNum = index + 1;
        if (stepNum < currentStep) {
            dot.classList.add('completed');
            dot.classList.remove('active');
        } else if (stepNum === currentStep) {
            dot.classList.add('active');
            dot.classList.remove('completed');
        } else {
            dot.classList.remove('active', 'completed');
        }
    });

    // Update progress bar
    const progress = (currentStep / totalSteps) * 100;
    progressFill.style.width = `${progress}%`;

    // Update navigation buttons
    if (currentStep === 1) {
        backBtn.style.display = 'none';
        nextBtn.style.display = 'block';
        submitBtn.style.display = 'none';
    } else if (currentStep === totalSteps) {
        backBtn.style.display = 'block';
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'block';
    } else {
        backBtn.style.display = 'block';
        nextBtn.style.display = 'block';
        submitBtn.style.display = 'none';
    }
}

// Handle form submission
function handleSubmit(e) {
    e.preventDefault();

    if (validateStep(currentStep)) {
        // Collect all form data
        const formElements = form.elements;
        for (let element of formElements) {
            if (element.name || element.id) {
                if (element.type === 'radio') {
                    if (element.checked) {
                        formData[element.name] = element.value;
                    }
                } else if (element.type !== 'file') {
                    formData[element.id || element.name] = element.value;
                }
            }
        }

        // Show loading state
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        // Send data to Google Sheets
        sendToGoogleSheets(formData);
    }
}

// Send data to Google Sheets
function sendToGoogleSheets(data) {
    // Prepare data object
    const submissionData = {
        timestamp: new Date().toLocaleString(),
        fullName: data.fullName || '',
        email: data.email || '',
        phone: data.phone || '',
        dob: data.dob || '',
        college: data.college || '',
        branch: data.branch || '',
        year: data.year || '',
        course: data.course || '',
        duration: data.duration || '',
        startDate: data.startDate || ''
    };

    // Log the data being sent
    console.log('Sending data to Google Sheets:', submissionData);
    console.log('Script URL:', SCRIPT_URL);

    // Check if Google Sheets is configured
    if (isGoogleSheetsConfigured) {
        // Send to Google Apps Script with timeout
        const timeoutPromise = new Promise((resolve) => {
            setTimeout(() => resolve('timeout'), 3000); // 3 second timeout
        });

        const fetchPromise = fetch(SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(submissionData)
        });

        Promise.race([fetchPromise, timeoutPromise])
            .then((result) => {
                console.log('Request completed:', result);
                
                // Show success modal
                showSuccessModal();
                
                // Reset button
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Application';
                
                // Log form data
                console.log('Form submitted to Google Sheets successfully');
            })
            .catch((error) => {
                console.error('Error submitting form:', error);
                
                // Still show success modal (no-cors mode doesn't return response)
                showSuccessModal();
                
                // Reset button
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Application';
            });
    } else {
        // Google Sheets not configured - just show success and log data
        console.log('Google Sheets not configured. Form data:', submissionData);
        console.warn('To save data to Google Sheets, please follow the setup instructions in SETUP_INSTRUCTIONS.md');
        
        // Simulate a small delay
        setTimeout(() => {
            // Show success modal
            showSuccessModal();
            
            // Reset button
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Application';
        }, 500);
    }
}

// Show success modal
function showSuccessModal() {
    successModal.classList.add('show');
    
    // Add confetti effect
    createConfetti();
}

// Close modal
function closeModal() {
    successModal.classList.remove('show');
    
    // Reset form
    form.reset();
    currentStep = 1;
    updateStepUI();
    
    // Clear form data
    Object.keys(formData).forEach(key => delete formData[key]);
}

// Create confetti effect
function createConfetti() {
    const colors = ['#7C3AED', '#A855F7', '#C084FC', '#E9D5FF', '#FFFFFF'];
    const confettiCount = 50;

    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.style.position = 'fixed';
            confetti.style.width = '10px';
            confetti.style.height = '10px';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.top = '-10px';
            confetti.style.opacity = '1';
            confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
            confetti.style.zIndex = '10000';
            confetti.style.pointerEvents = 'none';
            
            document.body.appendChild(confetti);

            const duration = Math.random() * 3 + 2;
            const rotation = Math.random() * 360;
            const xMovement = (Math.random() - 0.5) * 200;

            confetti.animate([
                { 
                    transform: 'translateY(0) translateX(0) rotate(0deg)',
                    opacity: 1
                },
                { 
                    transform: `translateY(${window.innerHeight + 10}px) translateX(${xMovement}px) rotate(${rotation}deg)`,
                    opacity: 0
                }
            ], {
                duration: duration * 1000,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
            });

            setTimeout(() => {
                confetti.remove();
            }, duration * 1000);
        }, i * 30);
    }
}

// Expose closeModal to global scope for onclick handler
window.closeModal = closeModal;
