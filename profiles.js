// Profile management for the musical notes game

import Storage from './storage.js';

const Profiles = {
    // Initialize profile selection screen
    init(container, onProfileSelected) {
        this.container = container;
        this.onProfileSelected = onProfileSelected;
        this.render();
    },

    // Render profile list
    render() {
        const profileNames = Storage.getAllProfileNames();
        const currentProfile = Storage.getCurrentProfile();
        
        this.container.innerHTML = '';
        
        if (profileNames.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.textContent = 'No profiles yet. Create one below!';
            emptyMsg.style.color = '#666';
            emptyMsg.style.margin = '20px 0';
            this.container.appendChild(emptyMsg);
        } else {
            profileNames.forEach(name => {
                const profileItem = document.createElement('div');
                profileItem.className = 'profile-item';
                if (name === currentProfile) {
                    profileItem.classList.add('selected');
                }
                
                const profileData = Storage.getProfile(name);
                const level = profileData ? profileData.level : 1;
                
                profileItem.innerHTML = `
                    <div class="profile-name"><strong>${this.escapeHtml(name)}</strong></div>
                    <div class="profile-level-chip">Level ${level}</div>
                `;
                
                profileItem.addEventListener('click', () => {
                    this.selectProfile(name);
                });
                
                this.container.appendChild(profileItem);
            });
        }
    },

    // Select a profile
    selectProfile(profileName) {
        Storage.setCurrentProfile(profileName);
        this.render();
        if (this.onProfileSelected) {
            this.onProfileSelected(profileName);
        }
    },

    // Create a new profile
    createProfile(name) {
        console.log('Profiles.createProfile called with:', name);
        
        if (!name || typeof name !== 'string') {
            console.error('Invalid name provided:', name);
            return { success: false, message: 'Please enter a profile name' };
        }
        
        const trimmedName = name.trim();
        
        if (!trimmedName) {
            return { success: false, message: 'Please enter a profile name' };
        }
        
        if (trimmedName.length > 20) {
            return { success: false, message: 'Profile name must be 20 characters or less' };
        }
        
        try {
            console.log('Calling Storage.createProfile with:', trimmedName);
            const created = Storage.createProfile(trimmedName);
            console.log('Storage.createProfile returned:', created);
            
            if (created) {
                Storage.setCurrentProfile(trimmedName);
                this.render();
                return { success: true, message: 'Profile created!' };
            } else {
                return { success: false, message: 'Profile name already exists' };
            }
        } catch (error) {
            console.error('Error in createProfile:', error);
            return { success: false, message: 'Error creating profile: ' + error.message };
        }
    },

    // Get current profile data
    getCurrentProfileData() {
        const profileName = Storage.getCurrentProfile();
        if (!profileName) {
            return null;
        }
        return Storage.getProfile(profileName);
    },

    // Update profile progress
    updateProfileProgress(level, noteStats) {
        const profileName = Storage.getCurrentProfile();
        if (!profileName) {
            return;
        }
        
        const profileData = Storage.getProfile(profileName);
        if (profileData) {
            profileData.level = level;
            profileData.noteStats = noteStats;
            profileData.lastPlayed = new Date().toISOString();
            Storage.saveProfile(profileName, profileData);
        }
    },

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

export default Profiles;

