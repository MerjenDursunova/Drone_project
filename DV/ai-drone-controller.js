class AIDroneController {
    constructor(droneSystem) {
        this.droneSystem = droneSystem;
        this.nextDroneId = 100; // Start high to avoid conflicts with CSV drones
        console.log('AI Drone Controller initialized');
    }

    async parseAndExecute(command) {
    const lowerCommand = command.toLowerCase().trim();
    
    console.log('🔍 AI Controller parsing command:', command);
    console.log('🔍 Lowercase command:', lowerCommand);
    
    // DEBUG: Check what keywords are being detected
    console.log('🔍 DEBUG - Keywords detected:');
    console.log('🔍 - set:', lowerCommand.includes('set'));
    console.log('🔍 - detection:', lowerCommand.includes('detection'));
    console.log('🔍 - range:', lowerCommand.includes('range'));
    console.log('🔍 - drone:', lowerCommand.includes('drone'));
    
    try {
        // Set battery command
        const setBatteryPattern = /set.*battery.*drone\s*(\d+).*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i;
        const setBatteryMatch = command.match(setBatteryPattern);
        
        if (setBatteryMatch || (lowerCommand.includes('set') && lowerCommand.includes('battery') && lowerCommand.includes('drone'))) {
            console.log('🔍 Matched set battery command');
            return this.handleSetBattery(command);
        }
        
        // Set detection range command - ADD DEBUGGING
        console.log('🔍 Checking detection range patterns...');
        const setDetectionPattern = /set.*detection.*range.*drone\s*(\d+).*?(\d+)/i;
        const setDetectionMatch = command.match(setDetectionPattern);
        console.log('🔍 Pattern match result:', setDetectionMatch);
        
        if (setDetectionMatch || (lowerCommand.includes('set') && lowerCommand.includes('detection') && lowerCommand.includes('range') && lowerCommand.includes('drone'))) {
            console.log('🔍 Matched set detection range command');
            return this.handleSetDetectionRange(command);
        }

        console.log('🔍 Checking signal patterns...');
        const setSignalPattern = /set.*signal.*drone\s*(\d+).*?(\d)/i;
        const setSignalMatch = command.match(setSignalPattern);
        
        if (setSignalMatch || (lowerCommand.includes('set') && lowerCommand.includes('signal') && lowerCommand.includes('drone'))) {
            console.log('🔍 Matched set signal command');
            return this.handleSetSignal(command);
        }

        // Set video feedback command
console.log('🔍 Checking video feedback patterns...');
if (lowerCommand.includes('video') && (lowerCommand.includes('on') || lowerCommand.includes('off') || lowerCommand.includes('toggle') || lowerCommand.includes('enable') || lowerCommand.includes('disable'))) {
    console.log('🔍 Matched set video feedback command');
    return this.handleSetVideoFeedback(command);
}
        
        // Spawn drone command
        if (lowerCommand.includes('spawn') || lowerCommand.includes('create') || lowerCommand.includes('add')) {
            console.log('🔍 Matched spawn command');
            return await this.handleSpawnDrone(command);
        }
        
        // List drones command
        if (lowerCommand.includes('list') || lowerCommand.includes('show') || lowerCommand.includes('status')) {
            console.log('🔍 Matched list command');
            return this.handleListDrones();
        }
        
        // Query drone data
        if ((lowerCommand.includes('battery') || lowerCommand.includes('signal') || lowerCommand.includes('position') || lowerCommand.includes('detection')) 
            && !lowerCommand.includes('set') && !lowerCommand.includes('change') && !lowerCommand.includes('update')) {
            console.log('🔍 Matched query command');
            return this.handleQueryDrone(command);
        }
        
        console.log('🔍 No command pattern matched');
        return {
            success: false,
            message: "I didn't understand that command. Try: 'spawn drone', 'list drones', 'set drone 1 battery to 50% at TP2', 'set drone 1 detection range to 30', or 'query drone 1 battery at TP2'."
        };
        
    } catch (error) {
        console.error('❌ Error in AI controller:', error);
        return {
            success: false,
            message: `Error executing command: ${error.message}`
        };
    }
}
    handleSpawnDrone(command) {
        // Generate a new drone with default values
        const newDroneId = this.nextDroneId++;
        const newDrone = {
            id: newDroneId,
            position: { x: 0, y: 0, z: 0 },
            battery: 100,
            state: 'Hovering',
            swarmId: -1,
            taskId: -1,
            detectionRange: 50,
            signalIntensity: 3,
            videoFeedback: false
        };

        // Add to runtime store across all timepoints
        if (this.droneSystem.runtimeStore) {
            this.droneSystem.runtimeStore.createDroneAcrossAllTimepoints(newDrone);
            
            // UPDATE DISPLAY - THIS IS THE FIX
            this.refreshDisplay();
            
            return {
                success: true,
                message: `✅ Successfully spawned Drone ${newDroneId} with default values`,
                action: 'spawn',
                data: newDrone
            };
        } else {
            return {
                success: false,
                message: 'Runtime store not available'
            };
        }
    }

    handleSetBattery(command) {
    if (!this.droneSystem.runtimeStore) {
        return {
            success: false,
            message: 'Runtime store not available'
        };
    }

    console.log('🔍 Processing set battery command:', command);

    // More flexible patterns to catch different command formats
    // In handleSetBattery method, improve the patterns:
const patterns = [
    /set.*battery.*drone\s*(\d+).*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i,
    /set.*drone\s*(\d+).*battery.*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i,
    /change.*battery.*drone\s*(\d+).*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i,
    /update.*battery.*drone\s*(\d+).*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i,
    /set.*battery.*of.*drone\s*(\d+).*to.*(\d+)%.*at.*(?:tp|timepoint)\s*(\d+)/i, // Your specific format
    /drone\s*(\d+).*battery.*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i,
    /battery.*drone\s*(\d+).*(?:tp|timepoint)\s*(\d+).*?(\d+)%/i
];
    let droneId, timepoint, batteryValue;

    for (const pattern of patterns) {
        const match = command.match(pattern);
        if (match) {
            droneId = parseInt(match[1]);
            timepoint = parseInt(match[2]);
            batteryValue = parseInt(match[3]);
            console.log('🔍 Pattern matched:', { droneId, timepoint, batteryValue });
            break;
        }
    }

    // If patterns didn't match, try manual extraction for "set the battery percentage of drone 1 to tp 2 to 45%"
    if (!droneId || !timepoint || !batteryValue) {
        // Look for "drone X", "tp Y", and "Z%" patterns separately
        const droneMatch = command.match(/drone\s*(\d+)/i);
        const tpMatch = command.match(/(?:tp|timepoint)\s*(\d+)/i);
        const batteryMatch = command.match(/(\d+)%/i);
        
        if (droneMatch && tpMatch && batteryMatch) {
            droneId = parseInt(droneMatch[1]);
            timepoint = parseInt(tpMatch[1]);
            batteryValue = parseInt(batteryMatch[1]);
            console.log('🔍 Manual extraction:', { droneId, timepoint, batteryValue });
        }
    }

    // Fallback: try to extract numbers if patterns didn't match
    if (!droneId || !timepoint || !batteryValue) {
        const numbers = command.match(/\d+/g);
        if (numbers && numbers.length >= 3) {
            droneId = parseInt(numbers[0]);
            timepoint = parseInt(numbers[1]);
            batteryValue = parseInt(numbers[2]);
            console.log('🔍 Fallback extraction:', { droneId, timepoint, batteryValue });
        }
    }

    // Validation
    if (!droneId || !timepoint || !batteryValue) {
        console.log('🔍 Missing parameters:', { droneId, timepoint, batteryValue });
        return {
            success: false,
            message: 'Please specify drone ID, timepoint, and battery percentage. Example: "set drone 1 battery to 50% at TP2"'
        };
    }

    if (batteryValue < 0 || batteryValue > 100) {
        return {
            success: false,
            message: 'Battery percentage must be between 0 and 100'
        };
    }

    // Set battery using runtime store
    console.log('🔍 Setting battery:', { droneId, timepoint, batteryValue });
    const success = this.droneSystem.runtimeStore.setBattery(droneId, timepoint, batteryValue);
    
    if (success) {
        // Update display
        this.refreshDisplay();
        
        return {
            success: true,
            message: `✅ Set drone ${droneId} battery to ${batteryValue}% at TP${timepoint}`,
            action: 'set_battery'
        };
    } else {
        return {
            success: false,
            message: `Failed to set battery for drone ${droneId} at TP${timepoint}. Make sure the drone and timepoint exist.`
        };
    }
}

handleSetDetectionRange(command) {
    if (!this.droneSystem.runtimeStore) {
        return {
            success: false,
            message: 'Runtime store not available'
        };
    }

    console.log('🔍 Processing set detection range command:', command);

    // Patterns for detection range commands
    const patterns = [
        /set.*detection.*range.*drone\s*(\d+).*?(\d+)/i,
        /set.*drone\s*(\d+).*detection.*range.*?(\d+)/i,
        /change.*detection.*range.*drone\s*(\d+).*?(\d+)/i,
        /update.*detection.*range.*drone\s*(\d+).*?(\d+)/i,
        /drone\s*(\d+).*detection.*range.*?(\d+)/i
    ];

    let droneId, detectionRange;

    for (const pattern of patterns) {
        const match = command.match(pattern);
        if (match) {
            droneId = parseInt(match[1]);
            detectionRange = parseInt(match[2]);
            console.log('🔍 Pattern matched:', { droneId, detectionRange });
            break;
        }
    }

    // Manual extraction if patterns didn't match
    if (!droneId || !detectionRange) {
        const droneMatch = command.match(/drone\s*(\d+)/i);
        const rangeMatch = command.match(/(\d+)\s*m/i) || command.match(/to\s*(\d+)/i) || command.match(/(\d+)$/);
        
        if (droneMatch && rangeMatch) {
            droneId = parseInt(droneMatch[1]);
            detectionRange = parseInt(rangeMatch[1]);
            console.log('🔍 Manual extraction:', { droneId, detectionRange });
        }
    }

    // Fallback: extract numbers
    if (!droneId || !detectionRange) {
        const numbers = command.match(/\d+/g);
        if (numbers && numbers.length >= 2) {
            droneId = parseInt(numbers[0]);
            detectionRange = parseInt(numbers[1]);
            console.log('🔍 Fallback extraction:', { droneId, detectionRange });
        }
    }

    // Validation
    if (!droneId || !detectionRange) {
        console.log('🔍 Missing parameters:', { droneId, detectionRange });
        return {
            success: false,
            message: 'Please specify drone ID and detection range. Example: "set drone 1 detection range to 30"'
        };
    }

    if (detectionRange < 0 || detectionRange > 200) {
        return {
            success: false,
            message: 'Detection range must be between 0 and 200 meters'
        };
    }

    // Default to current timepoint if not specified
    const timepoint = this.droneSystem.currentTimePoint || 1;

    // Set detection range using runtime store
    console.log('🔍 Setting detection range:', { droneId, timepoint, detectionRange });
    const success = this.droneSystem.runtimeStore.setDetectionRange 
    ? this.droneSystem.runtimeStore.setDetectionRange(droneId, timepoint, detectionRange)
    : this.droneSystem.runtimeStore.setDroneAtTimepoint(droneId, timepoint, 'detectionRange', detectionRange);
    if (success) {
        // Update display
        this.refreshDisplay();
        
        return {
            success: true,
            message: `✅ Set drone ${droneId} detection range to ${detectionRange}m at TP${timepoint}`,
            action: 'set_detection_range'
        };
    } else {
        return {
            success: false,
            message: `Failed to set detection range for drone ${droneId} at TP${timepoint}. Make sure the drone exists.`
        };
    }
}
    // ADD THE MISSING METHODS
    handleListDrones() {
        if (!this.droneSystem.runtimeStore) {
            return {
                success: false,
                message: 'Runtime store not available'
            };
        }

        const state = this.droneSystem.runtimeStore.exportState();
        const droneIds = Array.from(this.droneSystem.runtimeStore.droneData.keys());
        
        const drones = droneIds.map(id => {
            const allData = this.droneSystem.runtimeStore.getDroneAllTimepoints(id);
            const latest = allData ? allData[allData.length - 1] : null;
            return {
                id: id,
                state: latest ? latest.state : 'Unknown',
                battery: latest ? latest.battery : 0,
                swarmId: latest ? latest.swarmId : -1,
                taskId: latest ? latest.taskId : -1
            };
        });

        return {
            success: true,
            message: `Found ${drones.length} drones in the system`,
            action: 'list_drones',
            data: {
                count: drones.length,
                drones: drones
            }
        };
    }


    handleSetSignal(command) {
    if (!this.droneSystem.runtimeStore) {
        return {
            success: false,
            message: 'Runtime store not available'
        };
    }

    console.log('🔍 Processing set signal command:', command);

    // Enhanced patterns for signal commands with better timepoint support
    const patterns = [
        /set.*drone\s*(\d+).*signal.*(?:at|to|tp)\s*(\d+).*?(\d)/i,
        /set.*signal.*drone\s*(\d+).*(?:at|to|tp)\s*(\d+).*?(\d)/i,
        /set.*drone\s*(\d+).*tp\s*(\d+).*signal.*?(\d)/i,
        /drone\s*(\d+).*tp\s*(\d+).*signal.*?(\d)/i,
        /set.*signal.*drone\s*(\d+).*?(\d).*tp\s*(\d+)/i,
        /set.*drone\s*(\d+).*signal.*?(\d)/i,
        /drone\s*(\d+).*signal.*?(\d)/i,
        /signal.*drone\s*(\d+).*?(\d)/i
    ];

    let droneId, signalIntensity, timepoint;

    // Try all patterns
    for (const pattern of patterns) {
        const match = command.match(pattern);
        if (match) {
            // Different patterns have different group orders
            if (pattern.toString().includes('tp.*signal')) {
                droneId = parseInt(match[1]);
                timepoint = parseInt(match[2]);
                signalIntensity = parseInt(match[3]);
            } else if (pattern.toString().includes('signal.*tp')) {
                droneId = parseInt(match[1]);
                signalIntensity = parseInt(match[2]);
                timepoint = parseInt(match[3]);
            } else if (pattern.toString().includes('signal.*\\d')) {
                droneId = parseInt(match[1]);
                signalIntensity = parseInt(match[2]);
            } else {
                // Default: assume drone, signal, optional tp
                droneId = parseInt(match[1]);
                signalIntensity = parseInt(match[2]);
                if (match[3]) timepoint = parseInt(match[3]);
            }
            console.log('🔍 Pattern matched:', { droneId, signalIntensity, timepoint, pattern: pattern.toString() });
            break;
        }
    }

    // Additional extraction for "at tpX" format
    if (!timepoint) {
        const tpMatch = command.match(/(?:at|tp)\s*(\d+)/i);
        if (tpMatch) {
            timepoint = parseInt(tpMatch[1]);
            console.log('🔍 Extracted TP from "at/tp":', timepoint);
        }
    }

    // Manual extraction as fallback
    if (!droneId || !signalIntensity) {
        const droneMatch = command.match(/drone\s*(\d+)/i) || command.match(/(\d+)/);
        const signalMatch = command.match(/signal.*?(\d)/i) || command.match(/(\d)\s*$/);
        
        if (droneMatch && signalMatch) {
            droneId = parseInt(droneMatch[1]);
            signalIntensity = parseInt(signalMatch[1]);
            console.log('🔍 Manual extraction:', { droneId, signalIntensity });
        }
    }

    // Final fallback: extract all numbers
    if (!droneId || !signalIntensity) {
        const numbers = command.match(/\d+/g);
        if (numbers) {
            if (numbers.length >= 2) {
                droneId = parseInt(numbers[0]);
                signalIntensity = parseInt(numbers[1]);
                if (numbers.length >= 3) timepoint = parseInt(numbers[2]);
            } else if (numbers.length === 1) {
                // Assume it's signal intensity for current drone
                signalIntensity = parseInt(numbers[0]);
            }
            console.log('🔍 Fallback extraction:', { droneId, signalIntensity, timepoint });
        }
    }

    // Validation
    if (!droneId) {
        return {
            success: false,
            message: 'Please specify which drone. Example: "set drone 1 signal to 5" or "drone 2 signal 3"'
        };
    }

    if (!signalIntensity) {
        return {
            success: false,
            message: 'Please specify signal intensity (1-5). Example: "set drone 1 signal to 5"'
        };
    }

    if (signalIntensity < 1 || signalIntensity > 5) {
        return {
            success: false,
            message: 'Signal intensity must be between 1 and 5'
        };
    }

    // Use specified timepoint or default to current
    if (!timepoint) {
        timepoint = this.droneSystem.currentTimePoint || 1;
    }

    // Set signal intensity using runtime store - USE DEDICATED METHOD
    console.log('🔍 Setting signal intensity:', { droneId, timepoint, signalIntensity });
    const success = this.droneSystem.runtimeStore.setSignalIntensity 
        ? this.droneSystem.runtimeStore.setSignalIntensity(droneId, timepoint, signalIntensity)
        : this.droneSystem.runtimeStore.setDroneAtTimepoint(droneId, timepoint, 'signalIntensity', signalIntensity);
    
    if (success) {
        // Update display
        this.refreshDisplay();
        
        return {
            success: true,
            message: `✅ Set drone ${droneId} signal to ${signalIntensity}/5 at TP${timepoint}`,
            action: 'set_signal'
        };
    } else {
        return {
            success: false,
            message: `Failed to set signal for drone ${droneId} at TP${timepoint}. Make sure the drone exists.`
        };
    }
}

handleSetVideoFeedback(command) {
    if (!this.droneSystem.runtimeStore) {
        return {
            success: false,
            message: 'Runtime store not available'
        };
    }

    console.log('🔍 Processing set video feedback command:', command);

    // Patterns for video feedback commands
    const patterns = [
        /set.*drone\s*(\d+).*video.*(on|off)/i,
        /turn.*(on|off).*video.*drone\s*(\d+)/i,
        /set.*video.*(on|off).*drone\s*(\d+)/i,
        /drone\s*(\d+).*video.*(on|off)/i,
        /video.*drone\s*(\d+).*(on|off)/i,
        /(enable|disable).*video.*drone\s*(\d+)/i
    ];

    let droneId, videoState, timepoint;

    // Try all patterns
    for (const pattern of patterns) {
        const match = command.match(pattern);
        if (match) {
            if (pattern.toString().includes('turn.*(on|off)')) {
                // For "turn on/off video drone X" pattern
                videoState = match[1].toLowerCase();
                droneId = parseInt(match[2]);
            } else if (pattern.toString().includes('(enable|disable)')) {
                // For "enable/disable video drone X" pattern  
                videoState = match[1].toLowerCase() === 'enable' ? 'on' : 'off';
                droneId = parseInt(match[2]);
            } else {
                // For most other patterns
                droneId = parseInt(match[1]);
                videoState = match[2].toLowerCase();
            }
            console.log('🔍 Pattern matched:', { droneId, videoState, pattern: pattern.toString() });
            break;
        }
    }

    // Manual extraction if patterns didn't match
    if (!droneId || !videoState) {
        const droneMatch = command.match(/drone\s*(\d+)/i);
        const onMatch = command.match(/\bon\b/i);
        const offMatch = command.match(/\boff\b/i);
        
        if (droneMatch && (onMatch || offMatch)) {
            droneId = parseInt(droneMatch[1]);
            videoState = onMatch ? 'on' : 'off';
            console.log('🔍 Manual extraction:', { droneId, videoState });
        }
    }

    // Extract timepoint if specified
    const tpMatch = command.match(/(?:at|tp)\s*(\d+)/i);
    if (tpMatch) {
        timepoint = parseInt(tpMatch[1]);
        console.log('🔍 Extracted TP:', timepoint);
    }

    // Validation
    if (!droneId) {
        return {
            success: false,
            message: 'Please specify which drone. Example: "set drone 1 video on" or "turn off video for drone 2"'
        };
    }

    if (!videoState) {
        return {
            success: false,
            message: 'Please specify video state (on/off). Example: "set drone 1 video on" or "turn off video for drone 2"'
        };
    }

    // Convert to boolean
    const videoBoolean = videoState === 'on' ? true : false;

    // Use specified timepoint or default to current
    if (!timepoint) {
        timepoint = this.droneSystem.currentTimePoint || 1;
    }

    // Set video feedback using runtime store
    console.log('🔍 Setting video feedback:', { droneId, timepoint, videoBoolean });
    
    // Try the field name that worked for signal - "signalIntensity"
    // Video likely uses a similar pattern
    const success = this.droneSystem.runtimeStore.setVideoFeedback 
    ? this.droneSystem.runtimeStore.setVideoFeedback(droneId, timepoint, videoBoolean)
    : this.droneSystem.runtimeStore.setDroneAtTimepoint(droneId, timepoint, 'videoFeedback', videoBoolean);
    // If that doesn't work, try the field name that worked for detection range
    if (!success) {
        console.log('🔍 Trying alternative field name...');
        success = this.droneSystem.runtimeStore.setDroneAtTimepoint(droneId, timepoint, 'video', videoBoolean);
    }
    
    if (success) {
        // Update display
        this.refreshDisplay();
        
        const stateText = videoBoolean ? 'ON' : 'OFF';
        return {
            success: true,
            message: `✅ Set drone ${droneId} video feedback to ${stateText} at TP${timepoint}`,
            action: 'set_video_feedback'
        };
    } else {
        return {
            success: false,
            message: `Failed to set video feedback for drone ${droneId} at TP${timepoint}. Make sure the drone exists.`
        };
    }
}
    handleQueryDrone(command) {
        if (!this.droneSystem.runtimeStore) {
            return {
                success: false,
                message: 'Runtime store not available'
            };
        }

        // Extract drone ID and timepoint from command
        const droneMatch = command.match(/drone\s*(\d+)/i);
        const tpMatch = command.match(/tp\s*(\d+)|timepoint\s*(\d+)/i);
        
        if (!droneMatch) {
            return {
                success: false,
                message: 'Please specify a drone ID (e.g., "drone 1")'
            };
        }

        const droneId = parseInt(droneMatch[1]);
        const timepoint = tpMatch ? parseInt(tpMatch[1] || tpMatch[2]) : 1;

        // Get drone data
        const droneData = this.droneSystem.runtimeStore.getDroneAtTimepoint(droneId, timepoint);
        
        if (!droneData) {
            return {
                success: false,
                message: `Drone ${droneId} not found at timepoint ${timepoint}`
            };
        }

        let response = '';
        
        if (command.toLowerCase().includes('battery')) {
            response = `Drone ${droneId} battery at TP${timepoint}: ${droneData.battery}%`;
        } else if (command.toLowerCase().includes('signal')) {
            response = `Drone ${droneId} signal intensity at TP${timepoint}: ${droneData.signalIntensity}/5`;
        } else if (command.toLowerCase().includes('position')) {
            response = `Drone ${droneId} position at TP${timepoint}: (${droneData.position.x}, ${droneData.position.y}, ${droneData.position.z})`;
        } else {
            response = `Drone ${droneId} at TP${timepoint}: Battery ${droneData.battery}%, Signal ${droneData.signalIntensity}/5, Position (${droneData.position.x}, ${droneData.position.y}, ${droneData.position.z})`;
        }

        return {
            success: true,
            message: response,
            action: 'drone_status',
            data: droneData
        };
    }

    // ADD THIS METHOD TO REFRESH THE DISPLAY
    refreshDisplay() {
        // Update the main drone data display
        if (window.droneDataDisplay) {
            window.droneDataDisplay.update();
            console.log('✅ Refreshed drone data display');
        }
    }
}