// LocalStorage management for the musical notes game

const Storage = {
    // Get all profiles
    getProfiles() {
        const data = localStorage.getItem('notesGameProfiles');
        return data ? JSON.parse(data) : { profiles: {}, currentProfile: null };
    },

    // Save all profiles
    saveProfiles(data) {
        localStorage.setItem('notesGameProfiles', JSON.stringify(data));
    },

    // Get current profile
    getCurrentProfile() {
        const data = this.getProfiles();
        return data.currentProfile;
    },

    // Set current profile
    setCurrentProfile(profileName) {
        const data = this.getProfiles();
        data.currentProfile = profileName;
        this.saveProfiles(data);
    },

    // Get profile data
    getProfile(profileName) {
        const data = this.getProfiles();
        return data.profiles[profileName] || null;
    },

    // Save profile data
    saveProfile(profileName, profileData) {
        const data = this.getProfiles();
        data.profiles[profileName] = profileData;
        this.saveProfiles(data);
    },

    // Create a new profile
    createProfile(profileName) {
        try {
            console.log('Storage.createProfile called with:', profileName);
            const data = this.getProfiles();
            console.log('Current profiles data:', data);
            
            if (data.profiles[profileName]) {
                console.log('Profile already exists:', profileName);
                return false; // Profile already exists
            }
            
            data.profiles[profileName] = {
                level: 1,
                noteStats: {},
                lastPlayed: new Date().toISOString()
            };
            
            console.log('Saving new profile:', profileName);
            this.saveProfiles(data);
            console.log('Profile saved successfully');
            return true;
        } catch (error) {
            console.error('Error in Storage.createProfile:', error);
            throw error;
        }
    },

    // Get all profile names
    getAllProfileNames() {
        const data = this.getProfiles();
        return Object.keys(data.profiles);
    },

    // Delete a profile
    deleteProfile(profileName) {
        const data = this.getProfiles();
        if (data.profiles[profileName]) {
            delete data.profiles[profileName];
            if (data.currentProfile === profileName) {
                data.currentProfile = null;
            }
            this.saveProfiles(data);
            return true;
        }
        return false;
    }
};

export default Storage;

