// UI Functions for Cafe Finder

// Display cafe cards
function displayCards(cafes) {
    const container = document.getElementById('cards-container');
    container.innerHTML = '';

    cafes.forEach((cafe, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'swipe-wrapper';
        wrapper.style.zIndex = 200 - index;

        const card = document.createElement('div');
        card.className = 'location-card';

        // Generate a cafe image using a placeholder service
        const imageUrl = `https://picsum.photos/400/300?random=${cafe.id}`;

        card.innerHTML = `
            <img src="${imageUrl}" alt="${cafe.name}" loading="lazy" />
            <div class="content">
                <h3>${cafe.name}</h3>
                <p>⭐ Rating: ${cafe.rating}/5</p>
                <p>📍 ${cafe.address}</p>
                <p>🌍 ${cafe.city}</p>
                <p>☕ ${cafe.cuisine}</p>
                <small>💡 Swipe right to save, left to skip</small>
            </div>
        `;

        wrapper.appendChild(card);
        container.appendChild(wrapper);

        // Add swipe functionality with Hammer.js
        const hammertime = new Hammer(wrapper);
        
        hammertime.on('swipeleft', () => {
            wrapper.style.transform = 'translateX(-150%) rotate(-15deg)';
            wrapper.style.opacity = '0';
            setTimeout(() => {
                wrapper.remove();
                checkIfMoreCards();
            }, 300);
        });

        hammertime.on('swiperight', () => {
            saveCafe(cafe);
            wrapper.style.transform = 'translateX(150%) rotate(15deg)';
            wrapper.style.opacity = '0';
            setTimeout(() => {
                wrapper.remove();
                checkIfMoreCards();
            }, 300);
        });

        // Add click to flip functionality (optional)
        card.addEventListener('click', function(e) {
            if (e.target.tagName !== 'BUTTON') {
                card.style.transform = card.style.transform === 'rotateY(180deg)' ? '' : 'rotateY(180deg)';
            }
        });
    });
}

function checkIfMoreCards() {
    const remainingCards = document.querySelectorAll('.swipe-wrapper').length;
    if (remainingCards === 0) {
        document.getElementById('cards-container').innerHTML = `
            <div class="no-cafes">
                <h3>That's all for now! 🎉</h3>
                <p>You've seen all nearby cafes. Want to find more?</p>
                <button class="btn btn-primary" onclick="findCafes()" style="margin-top: 15px;">Find More Cafes</button>
            </div>
        `;
    }
}

// Save cafe to localStorage
function saveCafe(cafe) {
    let saved = JSON.parse(localStorage.getItem('savedCafes') || '[]');
    
    if (!saved.find(c => c.id === cafe.id)) {
        saved.push(cafe);
        localStorage.setItem('savedCafes', JSON.stringify(saved));
        
        // Show success message
        showToast(`${cafe.name} saved! 💖`);
    } else {
        showToast(`${cafe.name} is already saved!`);
    }
}

// Show saved cafes
function showSaved() {
    const container = document.getElementById('cards-container');
    const saved = JSON.parse(localStorage.getItem('savedCafes') || '[]');

    if (saved.length === 0) {
        container.innerHTML = `
            <div class="no-cafes">
                <h3>No saved cafes yet 💔</h3>
                <p>Swipe right on cafes you like to save them!</p>
                <button class="btn btn-primary" onclick="findCafes()" style="margin-top: 15px;">Find Cafes</button>
            </div>
        `;
        return;
    }

    container.innerHTML = '<div style="width: 100%; max-height: 500px; overflow-y: auto; padding: 10px;">' + 
        saved.map(cafe => `
            <div class="saved-cafe">
                <img src="https://picsum.photos/80/80?random=${cafe.id}" alt="${cafe.name}" />
                <div class="saved-cafe-info">
                    <h4>${cafe.name}</h4>
                    <p>⭐ ${cafe.rating}/5</p>
                    <p>📍 ${cafe.address}</p>
                    <p>🌍 ${cafe.city}</p>
                </div>
                <button class="btn-remove" onclick="removeCafe(${cafe.id})" title="Remove cafe">❌</button>
            </div>
        `).join('') + '</div>';
}

// Remove a specific saved cafe
function removeCafe(cafeId) {
    let saved = JSON.parse(localStorage.getItem('savedCafes') || '[]');
    const cafeToRemove = saved.find(c => c.id === cafeId);
    
    if (cafeToRemove) {
        saved = saved.filter(c => c.id !== cafeId);
        localStorage.setItem('savedCafes', JSON.stringify(saved));
        showToast(`${cafeToRemove.name} removed!`);
        
        // Refresh the saved cafes view
        showSaved();
    }
}

// Clear all saved cafes
function clearSaved() {
    if (confirm('Are you sure you want to clear all saved cafes?')) {
        localStorage.removeItem('savedCafes');
        showToast('All saved cafes cleared!');
        
        // If currently showing saved cafes, refresh the view
        if (document.querySelector('.saved-cafe')) {
            showSaved();
        }
    }
}

// Add keyboard navigation
document.addEventListener('keydown', function(e) {
    const cards = document.querySelectorAll('.swipe-wrapper');
    if (cards.length > 0) {
        const topCard = cards[cards.length - 1]; // Get the top card
        
        switch(e.key) {
            case 'ArrowLeft':
                // Simulate swipe left
                if (topCard) {
                    topCard.style.transform = 'translateX(-150%) rotate(-15deg)';
                    topCard.style.opacity = '0';
                    setTimeout(() => {
                        topCard.remove();
                        checkIfMoreCards();
                    }, 300);
                }
                break;
                
            case 'ArrowRight':
                // Simulate swipe right
                if (topCard) {
                    const cafeData = currentCafes[currentCafes.length - cards.length];
                    if (cafeData) {
                        saveCafe(cafeData);
                    }
                    topCard.style.transform = 'translateX(150%) rotate(15deg)';
                    topCard.style.opacity = '0';
                    setTimeout(() => {
                        topCard.remove();
                        checkIfMoreCards();
                    }, 300);
                }
                break;
        }
    }
});