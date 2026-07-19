// content.js - Complete Auto-Booking System

console.log('✅ IRCTC Auto-Booking Script Loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Message received:', request.action);
    
    if (request.action === 'autoLogin') {
        handleAutoLogin(request.username, request.password, sendResponse);
        return true;
    }
    else if (request.action === 'autoBook') {
        handleAutoBook(request.data, sendResponse);
        return true;
    }
});

// ============= AUTO LOGIN =============
async function handleAutoLogin(username, password, sendResponse) {
    console.log('🔐 Step 1: Starting auto-login...');
    
    try {
        // Wait for page to load
        await waitFor(1000);
        
        // Find username field - specifically for login form
        let usernameField = await waitForElement('input[type="text"]', 5000);
        console.log('✅ Username field found');
        
        // Fill username
        usernameField.value = username;
        usernameField.dispatchEvent(new Event('input', { bubbles: true }));
        usernameField.dispatchEvent(new Event('change', { bubbles: true }));
        usernameField.dispatchEvent(new Event('blur', { bubbles: true }));
        console.log('✅ Username filled:', username);
        
        // Wait for password field
        await waitFor(500);
        
        // Find password field
        let passwordField = document.querySelector('input[type="password"]');
        if (!passwordField) throw new Error('Password field not found');
        
        console.log('✅ Password field found');
        
        // Fill password
        passwordField.value = password;
        passwordField.dispatchEvent(new Event('input', { bubbles: true }));
        passwordField.dispatchEvent(new Event('change', { bubbles: true }));
        passwordField.dispatchEvent(new Event('blur', { bubbles: true }));
        console.log('✅ Password filled');
        
        // Wait for form to process
        await waitFor(500);
        
        // Find and click login button
        let loginBtn = null;
        const allButtons = document.querySelectorAll('button');
        
        for (let btn of allButtons) {
            const text = btn.textContent.toUpperCase();
            const ariaLabel = (btn.getAttribute('aria-label') || '').toUpperCase();
            
            if (text.includes('LOGIN') || text.includes('SIGN IN') || ariaLabel.includes('LOGIN')) {
                loginBtn = btn;
                console.log('✅ Login button found');
                break;
            }
        }
        
        if (!loginBtn) throw new Error('Login button not found');
        
        console.log('✅ Clicking login button...');
        loginBtn.click();
        loginBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        
        console.log('✅ Login submitted - waiting for authentication...');
        
        // Wait for dashboard/home to load
        await waitFor(3000);
        
        console.log('✅ Login complete');
        sendResponse({ 
            success: true, 
            message: '✅ LOGIN COMPLETE!\n✅ Username filled\n✅ Password filled\n✅ Login button clicked\n\nWaiting for dashboard...' 
        });
        
    } catch (error) {
        console.error('❌ Login error:', error);
        sendResponse({ success: false, message: '❌ Error: ' + error.message });
    }
}

// ============= AUTO BOOKING =============
async function handleAutoBook(bookingData, sendResponse) {
    console.log('🎫 Step 2: Starting auto-booking...', bookingData);
    
    try {
        // Wait for booking page to be ready
        await waitFor(1000);
        
        // Find all input fields on the page
        const allInputs = document.querySelectorAll('input[type="text"]');
        console.log('Found', allInputs.length, 'text input fields');
        
        let fromField = null;
        let toField = null;
        
        // Strategy 1: Find by aria-label or placeholder
        for (let input of allInputs) {
            const ariaLabel = (input.getAttribute('aria-label') || '').toLowerCase();
            const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
            const name = (input.getAttribute('name') || '').toLowerCase();
            
            console.log('Input:', { ariaLabel, placeholder, name });
            
            // Find FROM field
            if (!fromField && (ariaLabel.includes('from') || placeholder.includes('from') || name.includes('from'))) {
                fromField = input;
                console.log('✅ FROM field found');
            }
            
            // Find TO field
            if (!toField && (ariaLabel.includes('to') || placeholder.includes('to') || name.includes('to'))) {
                toField = input;
                console.log('✅ TO field found');
            }
        }
        
        // Strategy 2: Use position if not found
        if (!fromField && allInputs.length > 0) {
            fromField = allInputs[0];
            console.log('✅ Using first input as FROM field');
        }
        
        if (!toField && allInputs.length > 1) {
            toField = allInputs[1];
            console.log('✅ Using second input as TO field');
        }
        
        // Fill FROM
        if (fromField) {
            fromField.focus();
            fromField.value = bookingData.source;
            fromField.dispatchEvent(new Event('input', { bubbles: true }));
            fromField.dispatchEvent(new Event('change', { bubbles: true }));
            fromField.dispatchEvent(new Event('blur', { bubbles: true }));
            console.log('✅ FROM filled:', bookingData.source);
            
            // Select from autocomplete
            await waitFor(500);
            await selectFromAutocomplete(bookingData.source);
        } else {
            console.warn('⚠️ FROM field not found');
        }
        
        // Fill TO
        await waitFor(500);
        if (toField) {
            toField.focus();
            toField.value = bookingData.destination;
            toField.dispatchEvent(new Event('input', { bubbles: true }));
            toField.dispatchEvent(new Event('change', { bubbles: true }));
            toField.dispatchEvent(new Event('blur', { bubbles: true }));
            console.log('✅ TO filled:', bookingData.destination);
            
            // Select to autocomplete
            await waitFor(500);
            await selectFromAutocomplete(bookingData.destination);
        } else {
            console.warn('⚠️ TO field not found');
        }
        
        // Fill DATE
        await waitFor(500);
        const dateInput = document.querySelector('input[type="date"]') || 
                         document.querySelector('p-calendar input');
        
        if (dateInput && bookingData.journeyDate) {
            dateInput.focus();
            dateInput.value = bookingData.journeyDate;
            dateInput.dispatchEvent(new Event('input', { bubbles: true }));
            dateInput.dispatchEvent(new Event('change', { bubbles: true }));
            dateInput.dispatchEvent(new Event('blur', { bubbles: true }));
            console.log('✅ DATE filled:', bookingData.journeyDate);
        }
        
        // Click SEARCH button
        await waitFor(800);
        const searchBtn = Array.from(document.querySelectorAll('button, a')).find(elem => {
            const text = elem.textContent.toUpperCase();
            return text.includes('SEARCH') || text.includes('FIND TRAINS');
        });
        
        if (searchBtn) {
            console.log('✅ Clicking SEARCH button...');
            searchBtn.click();
            searchBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            console.log('✅ SEARCH clicked');
            
            sendResponse({ 
                success: true, 
                message: '✅ BOOKING FORM COMPLETED!\n✅ FROM: ' + bookingData.source + '\n✅ TO: ' + bookingData.destination + '\n✅ DATE: ' + bookingData.journeyDate + '\n✅ SEARCH clicked\n\nSearching trains...' 
            });
        } else {
            console.warn('⚠️ SEARCH button not found');
            sendResponse({ success: false, message: '⚠️ SEARCH button not found' });
        }
        
    } catch (error) {
        console.error('❌ Booking error:', error);
        sendResponse({ success: false, message: '❌ Error: ' + error.message });
    }
}

// ============= HELPER FUNCTIONS =============

function waitFor(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function waitForElement(selector, timeout = 5000) {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        
        const checkElement = () => {
            const element = document.querySelector(selector);
            if (element && element.offsetParent !== null) {
                resolve(element);
            } else if (Date.now() - startTime > timeout) {
                reject(new Error('Element not found: ' + selector));
            } else {
                setTimeout(checkElement, 100);
            }
        };
        
        checkElement();
    });
}

async function selectFromAutocomplete(searchText) {
    console.log('🔍 Looking for autocomplete option:', searchText);
    
    // Wait for autocomplete to appear
    await waitFor(300);
    
    const options = document.querySelectorAll('[role="option"], .p-autocomplete-item, .autocomplete-item, li');
    console.log('Found', options.length, 'options');
    
    for (let option of options) {
        const text = option.textContent.toUpperCase();
        
        if (text.includes(searchText.toUpperCase())) {
            console.log('✅ Autocomplete option matched:', option.textContent);
            option.click();
            option.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            return;
        }
    }
    
    console.warn('⚠️ Autocomplete option not found for:', searchText);
}

console.log('✅ IRCTC Auto-Booking Script Ready');
