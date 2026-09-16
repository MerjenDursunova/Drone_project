/**
 * Drone Data Display - Beautiful grouped view of all drone data
 * Updates in real-time as AI commands execute
 */

class DroneDataDisplay {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.runtimeStore = null;
        this.selectedDroneId = null;
        this.expandedTimepoints = new Set(); // Track which timepoints are expanded
        
        console.log('DroneDataDisplay initialized');
    }
    
    /**
     * Initialize with runtime store
     */
    initialize(runtimeStore) {
        this.runtimeStore = runtimeStore;
        this.render();
        console.log('✅ DroneDataDisplay connected to runtime store');
    }
    
    /**
     * Main render function - displays all drone data
     */
    render() {
        if (!this.runtimeStore) {
            this.container.innerHTML = '<div class="loading">Loading drone data...</div>';
            return;
        }
        
        const state = this.runtimeStore.exportState();
        
        let html = `
            <div class="drone-data-container">
                <div class="data-header">
                    <h2>🚁 Drone Fleet Data</h2>
                    <div class="data-stats">
                        <span class="stat">${state.csvDrones} Drones</span>
                        <span class="stat">${state.modifications} Changes</span>
                    </div>
                </div>
                <div class="drone-list">
        `;
        
        // Get all drone IDs
        const droneIds = Array.from(this.runtimeStore.droneData.keys()).sort((a, b) => a - b);
        
        droneIds.forEach(droneId => {
            html += this.renderDrone(droneId);
        });
        
        html += `
                </div>
            </div>
        `;
        
        this.container.innerHTML = html;
        this.attachEventListeners();
    }
    
    /**
     * Render a single drone's data (all timepoints)
     */
    renderDrone(droneId) {
        const allTimepoints = this.runtimeStore.getDroneAllTimepoints(droneId);
        
        if (!allTimepoints || allTimepoints.length === 0) {
            return '';
        }
        
        // Sort timepoints
        allTimepoints.sort((a, b) => {
            const tpA = parseInt(a.timepoint.replace('TP', ''));
            const tpB = parseInt(b.timepoint.replace('TP', ''));
            return tpA - tpB;
        });
        
        const isModified = allTimepoints.some(tp => tp.source === 'modified');
        
        let html = `
            <div class="drone-card ${isModified ? 'modified' : ''}" data-drone-id="${droneId}">
                <div class="drone-header" onclick="droneDataDisplay.toggleDrone(${droneId})">
                    <div class="drone-title">
                        <span class="drone-icon">🔹</span>
                        <span class="drone-name">Drone ${droneId}</span>
                        ${isModified ? '<span class="modified-badge">✏️ Modified</span>' : ''}
                    </div>
                    <div class="drone-summary">
                        ${allTimepoints.length} timepoints
                        <span class="expand-icon">▼</span>
                    </div>
                </div>
                <div class="drone-timepoints" id="drone-${droneId}-timepoints">
        `;
        
        allTimepoints.forEach(tpData => {
            html += this.renderTimepoint(droneId, tpData);
        });
        
        html += `
                </div>
            </div>
        `;
        
        return html;
    }
    
    /**
     * Render a single timepoint's data
     */
    renderTimepoint(droneId, tpData) {
        const isModified = tpData.source === 'modified';
        
        return `
            <div class="timepoint-card ${isModified ? 'modified' : ''}" data-drone-id="${droneId}" data-timepoint="${tpData.timepoint}">
                <div class="timepoint-header">
                    <span class="timepoint-label">${tpData.timepoint}</span>
                    ${isModified ? '<span class="modified-icon">⚡</span>' : ''}
                </div>
                <div class="timepoint-data">
                    <div class="data-row">
                        <span class="data-label">🔋 Battery:</span>
                        <span class="data-value battery-value ${this.getBatteryClass(tpData.battery)}">${tpData.battery}%</span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">📊 State:</span>
                        <span class="data-value">${tpData.state}</span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">📍 Position:</span>
                        <span class="data-value position-value">(${tpData.position.x.toFixed(1)}, ${tpData.position.y.toFixed(1)}, ${tpData.position.z.toFixed(1)})</span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">🎨 Swarm:</span>
                        <span class="data-value swarm-badge swarm-${tpData.swarmId}">Swarm ${tpData.swarmId}</span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">📹 Video:</span>
                        <span class="data-value video-status ${tpData.videoFeedback ? 'video-on' : 'video-off'}">
                            ${tpData.videoFeedback ? '✓ ON' : '✗ OFF'}
                        </span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">📡 Signal:</span>
                        <span class="data-value">${tpData.signalIntensity}/5</span>
                    </div>
                    <div class="data-row">
                        <span class="data-label">🎯 Detection:</span>
                        <span class="data-value">${tpData.detectionRange}m</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Get CSS class for battery level
     */
    getBatteryClass(battery) {
        if (battery >= 80) return 'battery-high';
        if (battery >= 50) return 'battery-medium';
        if (battery >= 20) return 'battery-low';
        return 'battery-critical';
    }
    
    /**
     * Toggle drone expansion
     */
    toggleDrone(droneId) {
        const timepointsDiv = document.getElementById(`drone-${droneId}-timepoints`);
        if (timepointsDiv) {
            timepointsDiv.classList.toggle('expanded');
        }
    }
    
    /**
     * Update display when data changes (called by AI commands)
     */
    update() {
        this.render();
        this.flashRecentChanges();
    }
    
    /**
     * Flash animation for recently changed values
     */
    flashRecentChanges() {
        const modifications = this.runtimeStore.getModifications();
        const recentMods = modifications.slice(-5); // Last 5 changes
        
        recentMods.forEach(mod => {
            const card = document.querySelector(`[data-drone-id="${mod.droneId}"][data-timepoint="${mod.timepoint}"]`);
            if (card) {
                card.classList.add('flash-change');
                setTimeout(() => {
                    card.classList.remove('flash-change');
                }, 2000);
            }
        });
    }
    
    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Already handled via onclick in HTML
    }
    
    /**
     * Highlight specific drone/timepoint (called when AI references it)
     */
    highlight(droneId, timepoint = null) {
        // Remove previous highlights
        document.querySelectorAll('.highlighted').forEach(el => {
            el.classList.remove('highlighted');
        });
        
        // Add new highlight
        if (timepoint) {
            const card = document.querySelector(`[data-drone-id="${droneId}"][data-timepoint="TP${timepoint}"]`);
            if (card) {
                card.classList.add('highlighted');
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        } else {
            const droneCard = document.querySelector(`[data-drone-id="${droneId}"].drone-card`);
            if (droneCard) {
                droneCard.classList.add('highlighted');
                droneCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }
}

// Make globally available
window.DroneDataDisplay = DroneDataDisplay;
window.droneDataDisplay = null; // Will be initialized when ready