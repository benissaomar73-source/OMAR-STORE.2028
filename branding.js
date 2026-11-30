document.addEventListener('DOMContentLoaded', () => {
    // --- Design Gallery Elements ---
    const uploadForm = document.getElementById('upload-design-form');
    const designImageInput = document.getElementById('design-image');
    const galleryContainer = document.getElementById('design-gallery-container');

    // --- Buyer Card Elements ---
    const cardNameInput = document.getElementById('card-buyer-name');
    const cardSurnameInput = document.getElementById('card-buyer-surname');
    const cardNumberInput = document.getElementById('card-buyer-number');
    const cardPhoneInput = document.getElementById('card-buyer-phone');
    const cardStateInput = document.getElementById('card-buyer-state');
    const printCardBtn = document.getElementById('print-card-btn');

    // Preview elements
    const previewName = document.getElementById('preview-name');
    const previewSurname = document.getElementById('preview-surname');
    const previewNumber = document.getElementById('preview-number');
    const previewPhone = document.getElementById('preview-phone');
    const previewState = document.getElementById('preview-state');
    const previewLogo = document.getElementById('preview-logo');

    const DESIGN_IMAGES_KEY = 'companyDesigns';

    // ===================================
    //      DESIGN GALLERY LOGIC
    // ===================================

    /**
     * Loads images from localStorage and renders them in the gallery.
     */
    function loadDesignImages() {
        if (!galleryContainer) return;
        const images = JSON.parse(localStorage.getItem(DESIGN_IMAGES_KEY)) || [];
        galleryContainer.innerHTML = '';

        if (previewLogo) {
            previewLogo.style.display = 'none'; // Hide by default
            previewLogo.src = ''; // Clear previous source
        }

        if (images.length === 0) {
            galleryContainer.innerHTML = '<p>No design images uploaded yet.</p>';
            return;
        }


        images.forEach(image => {
            const wrapper = document.createElement('div');
            wrapper.className = 'design-image-wrapper';
            wrapper.innerHTML = `
                <img src="${image.src}" alt="Company Design">
                <button class="btn-delete-design" data-id="${image.id}">&times;</button>
            `;
            galleryContainer.appendChild(wrapper);
        });

        // Display the latest uploaded image on the buyer card preview
        if (images.length > 0 && previewLogo) {
            const latestImage = images[images.length - 1];
            previewLogo.src = latestImage.src;
            previewLogo.style.display = 'block';
        }
    }

    /**
     * Handles the image upload form submission.
     */
    if (uploadForm) {
        uploadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const imageFile = designImageInput.files[0];

            if (!imageFile) {
                alert('Please select an image file.');
                return;
            }

            const reader = new FileReader();
            reader.readAsDataURL(imageFile);
            reader.onload = () => {
                const imageBase64 = reader.result;
                const images = JSON.parse(localStorage.getItem(DESIGN_IMAGES_KEY)) || [];
                
                const newImage = {
                    id: Date.now(),
                    src: imageBase64
                };

                images.push(newImage);
                localStorage.setItem(DESIGN_IMAGES_KEY, JSON.stringify(images));

                alert('Image uploaded successfully!');
                uploadForm.reset();
                loadDesignImages();
            };
            reader.onerror = () => {
                alert('Failed to read the image file.');
                console.error('FileReader error:', reader.error);
            };
        });
    }

    /**
     * Handles deleting a design image.
     */
    if (galleryContainer) {
        galleryContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-delete-design')) {
                const imageId = parseInt(e.target.dataset.id, 10);
                if (confirm('Are you sure you want to delete this image?')) {
                    let images = JSON.parse(localStorage.getItem(DESIGN_IMAGES_KEY)) || [];
                    images = images.filter(img => img.id !== imageId);
                    localStorage.setItem(DESIGN_IMAGES_KEY, JSON.stringify(images));
                    loadDesignImages();
                }
            }
        });
    }

    // ===================================
    //      BUYER CARD LOGIC
    // ===================================

    function updateCardPreview() {
        previewName.textContent = cardNameInput.value || 'First Name';
        previewSurname.textContent = cardSurnameInput.value || 'Surname';
        previewNumber.textContent = cardNumberInput.value || 'N/A';
        previewPhone.textContent = cardPhoneInput.value || 'N/A';
        previewState.textContent = cardStateInput.value || 'N/A';
    }

    const cardInputs = [cardNameInput, cardSurnameInput, cardNumberInput, cardPhoneInput, cardStateInput];
    cardInputs.forEach(input => {
        if (input) input.addEventListener('input', updateCardPreview);
    });

    if (printCardBtn) {
        printCardBtn.addEventListener('click', () => window.print());
    }

    // ===================================
    //      INITIALIZATION
    // ===================================
    loadDesignImages();
    updateCardPreview();
});