document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const verifyForm = document.getElementById('verify-form');
    const verifyMessage = document.getElementById('verify-message');

    // --- Intl-Tel-Input Initialization ---
    const registerPhoneInput = document.getElementById('register-phone');
    const loginPhoneInput = document.getElementById('login-phone');
    let registerIti, loginIti;

    const itiOptions = {
        utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.19/js/utils.js",
        initialCountry: "auto",
        geoIpLookup: function(callback) {
            fetch("https://ipapi.co/json")
              .then(res => res.json())
              .then(data => callback(data.country_code))
              .catch(() => callback("us"));
        },
        separateDialCode: true,
    };

    if (registerPhoneInput) {
        registerIti = window.intlTelInput(registerPhoneInput, itiOptions);
    }
    if (loginPhoneInput) {
        loginIti = window.intlTelInput(loginPhoneInput, itiOptions);
    }

    /**
     * Retrieves all users from localStorage.
     * @returns {Array} An array of user objects.
     */
    function getUsers() {
        return JSON.parse(localStorage.getItem('siteUsers')) || [];
    }

    /**
     * Saves the users array to localStorage.
     * @param {Array} users - The array of user objects to save.
     */
    function saveUsers(users) {
        localStorage.setItem('siteUsers', JSON.stringify(users));
    }

    // Handle user registration
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!registerIti.isValidNumber()) {
                alert('Please enter a valid phone number.');
                return;
            }

            const name = document.getElementById('register-name').value;
            const surname = document.getElementById('register-surname').value;
            const phone = registerIti.getNumber(); // Get full international number
            const email = document.getElementById('register-email').value;
            const gender = document.querySelector('input[name="gender"]:checked').value;
            const religion = document.getElementById('register-religion').value;
            const age = document.getElementById('register-age').value;

            const users = getUsers();

            // Check if phone number or email already exists
            if (users.some(user => user.phone === phone)) {
                alert('This phone number is already registered.'); 
                return;
            }
            if (users.some(user => user.email === email)) {
                alert('This email address is already registered.');
                return;
            }

            const newUser = { name, surname, phone, email, gender, religion, age: parseInt(age, 10) };
            users.push(newUser);
            saveUsers(users);

            alert('Registration successful! You can now log in with your phone number.');
            registerForm.reset();
            registerIti.setNumber(''); // Also reset the phone input UI
        });
    }

    // Handle login step 1: Request verification code
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!loginIti.isValidNumber()) {
                alert('Please enter a valid phone number.');
                return;
            }
            const phone = loginIti.getNumber();

            const users = getUsers();
            const user = users.find(u => u.phone === phone);

            if (!user) {
                alert('No account found with this phone number. Please register first.');
                return;
            }

            // Generate a random 4-digit code
            const verificationCode = Math.floor(1000 + Math.random() * 9000).toString();

            // Store the code and the phone number being verified in sessionStorage
            sessionStorage.setItem('verificationCode', verificationCode);
            sessionStorage.setItem('phoneToVerify', phone);

            // --- IMPORTANT: SMS IMPLEMENTATION ---
            // To send a real SMS, you need a backend server. The frontend (this code)
            // would make a request to your server, and the server would use an SMS service
            // like Twilio to send the code.

            /*
            // --- EXAMPLE: Code to call your backend ---
            fetch('/api/send-sms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phoneNumber: phone,
                    code: verificationCode 
                })
            })
            .then(response => response.json())
            .then(data => console.log('SMS send status:', data))
            .catch(error => console.error('Error sending SMS:', error));
            */

            // For now, we will continue to SIMULATE sending the SMS with an alert.
            alert(`--- SMS SIMULATION ---\nFor demonstration purposes, your login code is: ${verificationCode}`);
            
            // Update UI
            loginForm.classList.add('hidden');
            verifyForm.classList.remove('hidden');
            verifyMessage.textContent = `A code was "sent" to ${phone}. Please enter it below.`;
        });
    }

    // Handle login step 2: Verify the code
    if (verifyForm) {
        verifyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const enteredCode = document.getElementById('verify-code').value;
            const storedCode = sessionStorage.getItem('verificationCode');

            if (enteredCode === storedCode) {
                const phone = sessionStorage.getItem('phoneToVerify');
                const users = getUsers();
                const user = users.find(u => u.phone === phone);

                // Set authentication flags
                sessionStorage.setItem('isUserAuthenticated', 'true');
                sessionStorage.setItem('currentUser', JSON.stringify(user));

                // Log the successful login event with demographic details
                if (window.userActivityTracker) {
                    window.userActivityTracker.logEvent('user_login', {
                        gender: user.gender,
                        religion: user.religion,
                        age: user.age
                    });
                }
                // Clean up temporary session storage
                sessionStorage.removeItem('verificationCode');
                sessionStorage.removeItem('phoneToVerify');

                alert(`Welcome back, ${user.name}!`); 

                // Check if there's a redirect URL stored from a protected page
                const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
                if (redirectUrl) {
                    sessionStorage.removeItem('redirectAfterLogin'); // Clean up
                    window.location.href = redirectUrl; // Redirect to the intended page
                } else {
                    window.location.href = 'index.html'; // Default redirect to homepage
                }
            } else {
                alert('Invalid verification code. Please try again.');
            }
        });
    }
});