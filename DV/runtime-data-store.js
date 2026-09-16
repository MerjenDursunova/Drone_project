/**
 * Runtime Data Store - Single Source of Truth
 * 
 * This is the authoritative data store for all drone states.
 * - CSV loads initial data here
 * - All AI commands modify this store
 * - All queries read from this store
 * - Unity syncs with this store
 */

class RuntimeDataStore {
    constructor() {
        // Map of droneId -> timepoint -> data
        this.droneData = new Map();
        
        // Map of droneId -> current runtime state (for spawned drones)
        this.runtimeDrones = new Map();
        
        // Track modifications
        this.modifications = [];
        
        console.log('RuntimeDataStore initialized');
    }

    /**
     * Initialize from CSV data (one-time load)
     */
    initializeFromCSV(csvData) {
        console.log(`Loading ${csvData.length} CSV entries into runtime store...`);
        
        csvData.forEach(entry => {
            const droneId = entry.DroneID;
            const timepoint = entry.TimePoint;
            
            if (!this.droneData.has(droneId)) {
                this.droneData.set(droneId, new Map());
            }
            
            // Store the full entry
            this.droneData.get(droneId).set(timepoint, {
                droneId: droneId,
                timepoint: timepoint,
                position: {
                    x: entry.PositionX,
                    y: entry.PositionY,
                    z: entry.PositionZ
                },
                velocity: {
                    x: entry.VelocityX,
                    y: entry.VelocityY,
                    z: entry.VelocityZ
                },
                rotation: {
                    pitch: entry.Pitch,
                    roll: entry.Roll,
                    yaw: entry.Yaw
                },
                battery: entry['Battery Percentage'],
                state: entry.State,
                swarmId: entry.SwarmID,
                taskId: entry.TaskID,
                detectionRange: entry['Detection Range(Circle)'],
                signalIntensity: entry['Singal Intensity(At most 5)'],
                videoFeedback: entry['Video FeedbackOn'] === 'Yes',
                // Mark as original CSV data
                source: 'csv'
            });
        });
        
        console.log(`✅ Loaded data for ${this.droneData.size} drones`);
    }

    /**
     * Get drone data at specific timepoint
     */
    getDroneAtTimepoint(droneId, timepoint) {
        if (!this.droneData.has(droneId)) {
            return null;
        }
        
        const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
        const data = this.droneData.get(droneId).get(tpString);
        
        return data || null;
    }

    /**
     * Get battery at specific timepoint
     */
    getBattery(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.battery : null;
    }

    /**
     * Get signal intensity at specific timepoint
     */
    getSignalIntensity(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.signalIntensity : null;
    }

    /**
     * Get detection range at specific timepoint
     */
    getDetectionRange(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.detectionRange : null;
    }

    /**
     * Get video feedback status at specific timepoint
     */
    getVideoFeedback(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.videoFeedback : null;
    }

    /**
     * Get state at specific timepoint
     */
    getState(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.state : null;
    }

    /**
     * Get swarm ID at specific timepoint
     */
    getSwarmId(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.swarmId : null;
    }

    /**
     * Get position at specific timepoint
     */
    getPosition(droneId, timepoint) {
        const data = this.getDroneAtTimepoint(droneId, timepoint);
        return data ? data.position : null;
    }

    /**
     * Set battery at specific timepoint (SINGLE SOURCE OF TRUTH!)
     */
    setBattery(droneId, timepoint, batteryValue) {
        if (!this.droneData.has(droneId)) {
            console.error(`Drone ${droneId} not found in runtime store!`);
            return false;
        }
        
        const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
        const tpData = this.droneData.get(droneId);
        
        if (!tpData.has(tpString)) {
            console.error(`Timepoint ${tpString} not found for drone ${droneId}!`);
            return false;
        }
        
        const data = tpData.get(tpString);
        const oldValue = data.battery;
        data.battery = batteryValue;
        data.source = 'modified';
        
        // Track modification
        this.modifications.push({
            timestamp: Date.now(),
            droneId: droneId,
            timepoint: tpString,
            property: 'battery',
            oldValue: oldValue,
            newValue: batteryValue
        });
        
        console.log(`✅ Runtime Store: Set drone ${droneId} battery to ${batteryValue}% at ${tpString} (was ${oldValue}%)`);
        
        return true;
    }


    /**
 * Set signal intensity at specific timepoint (SINGLE SOURCE OF TRUTH!)
 */
setSignalIntensity(droneId, timepoint, signalValue) {
    if (!this.droneData.has(droneId)) {
        console.error(`Drone ${droneId} not found in runtime store!`);
        return false;
    }
    
    const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
    const tpData = this.droneData.get(droneId);
    
    if (!tpData.has(tpString)) {
        console.error(`Timepoint ${tpString} not found for drone ${droneId}!`);
        return false;
    }
    
    const data = tpData.get(tpString);
    const oldValue = data.signalIntensity;
    data.signalIntensity = signalValue;
    data.source = 'modified';
    
    // Track modification - SAME STRUCTURE AS BATTERY
    this.modifications.push({
        timestamp: Date.now(),
        droneId: droneId,
        timepoint: tpString,
        property: 'signalIntensity',
        oldValue: oldValue,
        newValue: signalValue
    });
    
    console.log(`✅ Runtime Store: Set drone ${droneId} signal intensity to ${signalValue} at ${tpString} (was ${oldValue})`);
    
    return true;
}

/**
 * Set detection range at specific timepoint (SINGLE SOURCE OF TRUTH!)
 */
setDetectionRange(droneId, timepoint, rangeValue) {
    if (!this.droneData.has(droneId)) {
        console.error(`Drone ${droneId} not found in runtime store!`);
        return false;
    }
    
    const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
    const tpData = this.droneData.get(droneId);
    
    if (!tpData.has(tpString)) {
        console.error(`Timepoint ${tpString} not found for drone ${droneId}!`);
        return false;
    }
    
    const data = tpData.get(tpString);
    const oldValue = data.detectionRange;
    data.detectionRange = rangeValue;
    data.source = 'modified';
    
    // Track modification - SAME STRUCTURE AS BATTERY
    this.modifications.push({
        timestamp: Date.now(),
        droneId: droneId,
        timepoint: tpString,
        property: 'detectionRange',
        oldValue: oldValue,
        newValue: rangeValue
    });
    
    console.log(`✅ Runtime Store: Set drone ${droneId} detection range to ${rangeValue}m at ${tpString} (was ${oldValue}m)`);
    
    return true;
}

/**
 * Set video feedback at specific timepoint (SINGLE SOURCE OF TRUTH!)
 */
setVideoFeedback(droneId, timepoint, videoValue) {
    if (!this.droneData.has(droneId)) {
        console.error(`Drone ${droneId} not found in runtime store!`);
        return false;
    }
    
    const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
    const tpData = this.droneData.get(droneId);
    
    if (!tpData.has(tpString)) {
        console.error(`Timepoint ${tpString} not found for drone ${droneId}!`);
        return false;
    }
    
    const data = tpData.get(tpString);
    const oldValue = data.videoFeedback;
    data.videoFeedback = videoValue;
    data.source = 'modified';
    
    // Track modification - SAME STRUCTURE AS BATTERY
    this.modifications.push({
        timestamp: Date.now(),
        droneId: droneId,
        timepoint: tpString,
        property: 'videoFeedback',
        oldValue: oldValue,
        newValue: videoValue
    });
    
    console.log(`✅ Runtime Store: Set drone ${droneId} video feedback to ${videoValue} at ${tpString} (was ${oldValue})`);
    
    return true;
}

    /**
     * Set drone data at specific timepoint (alias for updateDroneAtTimepoint for AI compatibility)
     */
    setDroneAtTimepoint(droneId, timepoint, property, value) {
        const updates = {};
        updates[property] = value;
        return this.updateDroneAtTimepoint(droneId, timepoint, updates);
    }

    /**
     * Get all data for a drone
     */
    getDroneAllTimepoints(droneId) {
        if (!this.droneData.has(droneId)) {
            return null;
        }
        
        return Array.from(this.droneData.get(droneId).values());
    }

    /**
     * Get all drones at specific timepoint
     */
    getAllDronesAtTimepoint(timepoint) {
        const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
        const result = [];
        
        for (const [droneId, tpData] of this.droneData.entries()) {
            if (tpData.has(tpString)) {
                result.push(tpData.get(tpString));
            }
        }
        
        return result;
    }

    /**
     * Get drones in swarm at timepoint
     */
    getDronesInSwarm(swarmId, timepoint = null) {
        if (timepoint !== null) {
            const dronesAtTP = this.getAllDronesAtTimepoint(timepoint);
            return dronesAtTP.filter(d => d.swarmId === swarmId).map(d => d.droneId);
        } else {
            // Get drones that are EVER in this swarm
            const drones = new Set();
            for (const [droneId, tpData] of this.droneData.entries()) {
                for (const data of tpData.values()) {
                    if (data.swarmId === swarmId) {
                        drones.add(droneId);
                        break;
                    }
                }
            }
            return Array.from(drones);
        }
    }

    /**
     * Get drones with video feedback status
     */
    getDronesWithVideoStatus(status, timepoint = null) {
        if (timepoint !== null) {
            const dronesAtTP = this.getAllDronesAtTimepoint(timepoint);
            return dronesAtTP.filter(d => d.videoFeedback === status).map(d => d.droneId);
        } else {
            // Get drones with this status at any point
            const drones = new Set();
            for (const [droneId, tpData] of this.droneData.entries()) {
                for (const data of tpData.values()) {
                    if (data.videoFeedback === status) {
                        drones.add(droneId);
                        break;
                    }
                }
            }
            return Array.from(drones);
        }
    }

    /**
     * Update drone data at a specific timepoint
     * @param {number} droneId - The ID of the drone to update
     * @param {number} timepoint - The timepoint to update
     * @param {Object} updates - Key-value pairs of properties to update
     * @returns {boolean} - True if update was successful
     */
    updateDroneAtTimepoint(droneId, timepoint, updates) {
        if (!this.droneData.has(droneId)) {
            console.error(`Drone ${droneId} not found in runtime store!`);
            return false;
        }

        const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;
        const tpData = this.droneData.get(droneId);

        // If timepoint doesn't exist, create it by copying from the previous timepoint
        if (!tpData.has(tpString)) {
            const timepoints = Array.from(tpData.keys())
                .filter(tp => !isNaN(parseInt(tp.replace('TP', ''))))
                .map(tp => parseInt(tp.replace('TP', '')))
                .sort((a, b) => a - b);

            let baseTp = null;
            for (let i = timepoints.length - 1; i >= 0; i--) {
                if (timepoints[i] < timepoint) {
                    baseTp = `TP${timepoints[i]}`;
                    break;
                }
            }

            if (baseTp) {
                const baseData = JSON.parse(JSON.stringify(tpData.get(baseTp)));
                baseData.timepoint = tpString;
                baseData.source = 'generated';
                tpData.set(tpString, baseData);
            } else {
                console.error(`No base timepoint found for drone ${droneId} at ${tpString}`);
                return false;
            }
        }

        // Apply updates
        const data = tpData.get(tpString);
        const oldValues = {};

        Object.entries(updates).forEach(([key, value]) => {
            // Skip special properties
            if (key === '__applyAllTimepoints') return;

            oldValues[key] = data[key];
            data[key] = value;
        });

        // Track modification
        this.modifications.push({
            timestamp: Date.now(),
            droneId: droneId,
            timepoint: tpString,
            property: Object.keys(updates).filter(k => k !== '__applyAllTimepoints').join(', '),
            oldValues: oldValues,
            newValues: updates
        });

        console.log(`✅ Runtime Store: Updated drone ${droneId} at ${tpString} with`, updates);
        return true;
    }

    /**
     * Get the maximum timepoint available across all drones
     * @returns {number} - The highest timepoint number
     */
    getMaxTimepoint() {
        let maxTP = 0;
        this.droneData.forEach((timepointMap) => {
            timepointMap.forEach((_, timepoint) => {
                const tpNum = parseInt(timepoint.replace('TP', ''));
                if (tpNum > maxTP) maxTP = tpNum;
            });
        });
        return maxTP || 10; // Default to 10 if no data
    }

    /**
     * Add runtime-spawned drone
     */
    addRuntimeDrone(droneId, droneData) {
        this.runtimeDrones.set(droneId, {
            ...droneData,
            source: 'runtime',
            spawnedAt: Date.now()
        });
        
        console.log(`✅ Runtime Store: Added spawned drone ${droneId}`);
    }

    /**
     * Get runtime drone state
     */
    getRuntimeDrone(droneId) {
        return this.runtimeDrones.get(droneId) || null;
    }

    /**
     * Get all modifications log
     */
    getModifications() {
        return this.modifications;
    }

    /**
     * Create a full drone record at a specific timepoint (for runtime-spawned drones)
     * This ensures the UI shows all fields (battery, state, signal, video, etc.).
     */
    createDroneAtTimepoint(drone, timepoint) {
        const tpString = typeof timepoint === 'string' ? timepoint : `TP${timepoint}`;

        if (!this.droneData.has(drone.id)) {
            this.droneData.set(drone.id, new Map());
        }

        const tpMap = this.droneData.get(drone.id);

        // Compose a full record, mirroring CSV schema
        const record = {
            droneId: drone.id,
            timepoint: tpString,
            position: {
                x: (drone.position && typeof drone.position.x === 'number') ? drone.position.x : 0,
                y: (drone.position && typeof drone.position.y === 'number') ? drone.position.y : 0,
                z: (drone.position && typeof drone.position.z === 'number') ? drone.position.z : 0
            },
            velocity: {
                x: (drone.velocity && typeof drone.velocity.x === 'number') ? drone.velocity.x : 0,
                y: (drone.velocity && typeof drone.velocity.y === 'number') ? drone.velocity.y : 0,
                z: (drone.velocity && typeof drone.velocity.z === 'number') ? drone.velocity.z : 0
            },
            rotation: {
                pitch: (drone.rotation && typeof drone.rotation.pitch === 'number') ? drone.rotation.pitch : 0,
                roll: (drone.rotation && typeof drone.rotation.roll === 'number') ? drone.rotation.roll : 0,
                yaw: (drone.rotation && typeof drone.rotation.yaw === 'number') ? drone.rotation.yaw : 0
            },
            battery: drone.battery,
            state: drone.state,
            swarmId: drone.swarmId,
            taskId: (typeof drone.taskId === 'number') ? drone.taskId : -1,
            detectionRange: drone.detectionRange,
            signalIntensity: drone.signalIntensity,
            videoFeedback: !!drone.videoFeedback,
            source: 'runtime'
        };

        tpMap.set(tpString, record);

        // Track creation as a modification for UI flash
        this.modifications.push({
            timestamp: Date.now(),
            droneId: drone.id,
            timepoint: tpString,
            property: 'created',
            oldValue: null,
            newValue: record
        });

        // Also keep a runtime snapshot for quick lookup
        this.addRuntimeDrone(drone.id, record);

        return true;
    }

    /**
     * Create full records for a drone across all timepoints
     */
    createDroneAcrossAllTimepoints(drone) {
        const maxTP = this.getMaxTimepoint();
        for (let tp = 1; tp <= maxTP; tp++) {
            this.createDroneAtTimepoint(drone, tp);
        }
        return true;
    }

    /**
     * Export current state for debugging
     */
    exportState() {
        return {
            csvDrones: Array.from(this.droneData.keys()).filter(id => 
                this.getDroneAllTimepoints(id).some(tp => tp.source === 'csv')
            ).length,
            runtimeDrones: Array.from(this.droneData.keys()).filter(id => 
                this.getDroneAllTimepoints(id).some(tp => tp.source === 'runtime')
            ).length,
            modifications: this.modifications.length,
            maxTimepoint: this.getMaxTimepoint(),
            data: Array.from(this.droneData.entries()).map(([id, tpMap]) => ({
                droneId: id,
                timepoints: Array.from(tpMap.keys())
            }))
        };
    }
}

// Make globally available
window.RuntimeDataStore = RuntimeDataStore;