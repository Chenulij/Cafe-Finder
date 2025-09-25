// Main JavaScript file for Cafe Finder
// Global variables
let currentCafes = [];
let currentIndex = 0;

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing app...');
    
    // Add Enter key support for search
    const searchInput = document.getElementById('citySearch');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchCityForCafes();
            }
        });
        console.log('Search input event listener added');
    } else {
        console.error('Search input not found!');
    }
});

// Get user's location
function getLocation() {
    const cache = JSON.parse(localStorage.getItem('cachedLocation') || '{}');
    const now = Date.now();

    // Check if cached location is less than 10 minutes old
    if (cache.timestamp && now - cache.timestamp < 10 * 60 * 1000) {
        useLocation(cache.lat, cache.lng);
        return;
    }

    // Show loading
    document.getElementById('cards-container').innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Getting your location...</p>
        </div>
    `;

    // Get current position
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                // Cache location
                localStorage.setItem('cachedLocation', JSON.stringify({ 
                    lat, lng, timestamp: now 
                }));
                
                useLocation(lat, lng);
            },
            (error) => {
                console.error('Location error:', error);
                document.getElementById('cards-container').innerHTML = `
                    <div class="no-cafes">
                        <h3>Location Access Needed 📍</h3>
                        <p>Please enable location access to find cafes near you!</p>
                        <button class="btn btn-primary" onclick="getLocation()" style="margin-top: 15px;">Try Again</button>
                    </div>
                `;
            }
        );
    } else {
        document.getElementById('cards-container').innerHTML = `
            <div class="no-cafes">
                <h3>Location Not Supported 😔</h3>
                <p>Your browser doesn't support location services.</p>
            </div>
        `;
    }
}

// Search for cafes in a specific city
async function searchCityForCafes() {
    const cityInput = document.getElementById('citySearch');
    if (!cityInput) {
        console.error('City search input not found!');
        showToast('Search input not found. Please refresh the page.');
        return;
    }
    
    const cityName = cityInput.value.trim();
    
    console.log('Searching for city:', cityName);
    
    if (!cityName) {
        showToast('Please enter a city name!');
        return;
    }

    document.getElementById('cards-container').innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Searching for cafes in ${cityName}...</p>
        </div>
    `;

    try {
        // First, get coordinates for the city using Nominatim
        const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName)}&limit=1`;
        console.log('Geocoding URL:', geocodeUrl);
        
        const geocodeResponse = await fetch(geocodeUrl);
        const geocodeData = await geocodeResponse.json();
        console.log('Geocoding response:', geocodeData);

        if (geocodeData.length === 0) {
            document.getElementById('cards-container').innerHTML = `
                <div class="no-cafes">
                    <h3>City not found 🗺️</h3>
                    <p>We couldn't find "${cityName}". Please try a different city name.</p>
                    <p><small>Try: "Colombo, Sri Lanka" or just "Colombo"</small></p>
                    <button class="btn btn-primary" onclick="focusSearch()" style="margin-top: 15px;">Try Again</button>
                </div>
            `;
            return;
        }

        const lat = parseFloat(geocodeData[0].lat);
        const lng = parseFloat(geocodeData[0].lon);
        const displayName = geocodeData[0].display_name;
        
        console.log('Found coordinates:', lat, lng, displayName);

        // Update the loading message with the found city
        document.getElementById('cards-container').innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Found: ${displayName}</p>
                <p>Searching for cafes...</p>
            </div>
        `;

        // Now search for cafes in that city (increased radius for better results)
        await searchCafesInLocation(lat, lng, cityName, 3000); // 3km radius

    } catch (error) {
        console.error('Error searching city:', error);
        document.getElementById('cards-container').innerHTML = `
            <div class="no-cafes">
                <h3>Search Error 😔</h3>
                <p>Unable to search for cafes in "${cityName}". This might be due to network issues.</p>
                <p><small>Error: ${error.message}</small></p>
                <button class="btn btn-primary" onclick="searchCityForCafes()" style="margin-top: 15px;">Retry</button>
            </div>
        `;
    }
}

// Helper function to focus search input
function focusSearch() {
    const searchInput = document.getElementById('citySearch');
    if (searchInput) {
        searchInput.focus();
    }
}

// Separate function for searching cafes in a specific location
async function searchCafesInLocation(lat, lng, cityName = null, radius = 1500) {
    try {
        // Using Overpass API to find cafes from OpenStreetMap
        const query = `
            [out:json][timeout:25];
            (
                node["amenity"="cafe"](around:${radius},${lat},${lng});
                way["amenity"="cafe"](around:${radius},${lat},${lng});
                relation["amenity"="cafe"](around:${radius},${lat},${lng});
                node["amenity"="restaurant"]["cuisine"~"coffee"](around:${radius},${lat},${lng});
            );
            out center meta;
        `;
        
        console.log('Overpass query:', query);
        
        const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
        console.log('Fetching from Overpass API...');
        
        const response = await fetch(overpassUrl);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Overpass API response:', data);

        if (data.elements && data.elements.length > 0) {
            // Process the data to match our format
            const cafes = data.elements
                .filter(element => element.tags && (element.tags.name || element.tags.brand))
                .map(element => ({
                    name: element.tags.name || element.tags.brand || `Cafe ${element.id}`,
                    id: element.id,
                    lat: element.lat || element.center?.lat,
                    lng: element.lon || element.center?.lon,
                    address: formatAddress(element.tags),
                    rating: generateRating(),
                    cuisine: element.tags.cuisine || element.tags.amenity === 'cafe' ? 'Coffee & More' : 'Restaurant & Coffee',
                    website: element.tags.website || null,
                    phone: element.tags.phone || null,
                    city: cityName || 'Near you'
                }))
                .slice(0, 25);

            console.log('Processed cafes:', cafes.length);

            if (cafes.length > 0) {
                currentCafes = cafes;
                currentIndex = 0;
                displayCards(cafes);
            } else {
                showNoCafes(cityName);
            }
        } else {
            console.log('No cafes found in API response');
            showNoCafes(cityName);
        }
    } catch (error) {
        console.error('Error fetching cafes:', error);
        const locationText = cityName ? `in ${cityName}` : 'nearby';
        document.getElementById('cards-container').innerHTML = `
            <div class="no-cafes">
                <h3>Search Error 😅</h3>
                <p>Unable to load cafes ${locationText}.</p>
                <p><small>Error: ${error.message}</small></p>
                <p><small>This might be due to network issues or API limits.</small></p>
                <button class="btn btn-primary" onclick="${cityName ? 'searchCityForCafes()' : 'findCafes()'}" style="margin-top: 15px;">Try Again</button>
            </div>
        `;
    }
}

// Updated useLocation to use the new searchCafesInLocation function
async function useLocation(lat, lng, cityName = null) {
    if (!cityName) {
        document.getElementById('cards-container').innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Finding amazing cafes...</p>
            </div>
        `;
    }

    await searchCafesInLocation(lat, lng, cityName);
}

// Helper functions
function formatAddress(tags) {
    const parts = [];
    if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
    if (tags['addr:street']) parts.push(tags['addr:street']);
    if (tags['addr:city']) parts.push(tags['addr:city']);
    return parts.join(', ') || 'Address not available';
}

function generateRating() {
    return (Math.random() * 2 + 3).toFixed(1); // Random rating between 3.0 and 5.0
}

function showNoCafes(cityName = null) {
    const locationText = cityName ? `in ${cityName}` : 'nearby';
    const buttonAction = cityName ? 'searchCityForCafes()' : 'findCafes()';
    
    document.getElementById('cards-container').innerHTML = `
        <div class="no-cafes">
            <h3>No cafes found ${locationText} 😔</h3>
            <p>Try ${cityName ? 'a different city' : 'expanding your search area or check a different location'}!</p>
            <button class="btn btn-primary" onclick="${buttonAction}" style="margin-top: 15px;">Try Again</button>
        </div>
    `;
}

// Find cafes function (main entry point)
function findCafes() {
    getLocation();
}

// Toast notification
function showToast(message) {
    // Remove existing toast if any
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        font-weight: 500;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}