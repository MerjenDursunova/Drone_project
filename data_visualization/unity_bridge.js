/**
 * Unity WebGL Bridge
 * This file provides JavaScript functions to communicate with Unity WebGL
 * 
 * IMPORTANT: This assumes your Unity build is loaded as 'unityInstance'
 * Adjust the variable name if different in your HTML
 */

// Global reference to Unity instance (set this after Unity loads)
let unityInstance = null;

/**
 * Initialize the Unity bridge
 * Call this after Unity WebGL loads
 * @param {Object} instance - The Unity instance object
 */
function initUnityBridge(instance) {
    unityInstance = instance;
    console.log("Unity Bridge initialized");
}

/**
 * Helper function to send message to Unity
 * @param {string} objectName - Name of GameObject in Unity scene
 * @param {string} methodName - Name of the method to call
 * @param {string} parameter - Parameter to pass (always string)
 * @returns {Promise} Promise that resolves when message is sent
 */
function sendToUnity(objectName, methodName, parameter = "") {
    return new Promise((resolve, reject) => {
        if (!unityInstance) {
            console.error("Unity instance not initialized! Call initUnityBridge first.");
            reject("Unity not initialized");
            return;
        }
        
        try {
            console.log(`Sending to Unity: ${objectName}.${methodName}(${parameter})`);
            unityInstance.SendMessage(objectName, methodName, parameter);
            resolve();
        } catch (error) {
            console.error("Error sending message to Unity:", error);
            reject(error);
        }
    });
}

// ==================== DRONE CONTROL FUNCTIONS ====================

/**
 * Spawn a new drone at the specified position
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @param {number} z - Z coordinate
 * @returns {Promise}
 */
async function spawnDrone(x, y, z) {
    const positionStr = `${x},${y},${z}`;
    return sendToUnity("WebBridge", "SpawnDrone", positionStr);
}

/**
 * Set drone battery at a specific timepoint
 * @param {number} droneId - Drone ID
 * @param {number} battery - Battery percentage (0-100)
 * @param {number} timepoint - Timepoint index
 * @returns {Promise}
 */
async function setDroneBattery(droneId, battery, timepoint) {
    const params = `${droneId},${battery},${timepoint}`;
    return sendToUnity("WebBridge", "SetDroneBattery", params);
}

/**
 * Get drone battery at a specific timepoint
 * @param {number} droneId - Drone ID
 * @param {number} timepoint - Timepoint index
 * @returns {Promise}
 */
async function getDroneBattery(droneId, timepoint) {
    const params = `${droneId},${timepoint}`;
    return sendToUnity("WebBridge", "GetDroneBattery", params);
}

/**
 * Assign drone to a swarm
 * @param {number} droneId - Drone ID
 * @param {number} swarmId - Swarm ID
 * @returns {Promise}
 */
async function assignDroneToSwarm(droneId, swarmId) {
    const params = `${droneId},${swarmId}`;
    return sendToUnity("WebBridge", "AssignDroneToSwarm", params);
}

/**
 * Select/highlight a specific drone
 * @param {number} droneId - Drone ID
 * @returns {Promise}
 */
async function selectDrone(droneId) {
    return sendToUnity("WebBridge", "WebSelectDrone", droneId.toString());
}

/**
 * Start the simulation
 * @returns {Promise}
 */
async function startSimulation() {
    return sendToUnity("WebBridge", "StartSimulation", "");
}

/**
 * Pause the simulation
 * @returns {Promise}
 */
async function pauseSimulation() {
    return sendToUnity("WebBridge", "PauseSimulation", "");
}

/**
 * Resume the simulation
 * @returns {Promise}
 */
async function resumeSimulation() {
    return sendToUnity("WebBridge", "ResumeSimulation", "");
}

/**
 * Reset the simulation
 * @returns {Promise}
 */
async function resetSimulation() {
    return sendToUnity("WebBridge", "ResetSimulation", "");
}

/**
 * Toggle paths visibility
 * @returns {Promise}
 */
async function togglePaths() {
    return sendToUnity("WebBridge", "TogglePaths", "");
}

/**
 * Toggle detection range visibility
 * @returns {Promise}
 */
async function toggleDetectionRange() {
    return sendToUnity("WebBridge", "ToggleDetectionRange", "");
}

/**
 * Isolate a specific drone (or show all)
 * @param {number} droneId - Drone ID (use 0 to show all)
 * @returns {Promise}
 */
async function isolateDrone(droneId) {
    return sendToUnity("WebBridge", "ToggleDroneIsolation", droneId.toString());
}

// ==================== AI COMMAND PARSER ====================

/**
 * Parse natural language AI commands and execute Unity functions
 * This is what your AI should call
 * @param {string} command - Natural language command
 * @returns {Promise<string>} Result message
 */
async function executeAICommand(command) {
    command = command.toLowerCase().trim();
    
    try {
        // Spawn drone commands
        if (command.includes("spawn drone")) {
            const match = command.match(/spawn drone at (\d+\.?\d*),\s*(\d+\.?\d*),\s*(\d+\.?\d*)/);
            if (match) {
                const x = parseFloat(match[1]);
                const y = parseFloat(match[2]);
                const z = parseFloat(match[3]);
                await spawnDrone(x, y, z);
                return `Spawned drone at position (${x}, ${y}, ${z})`;
            }
        }
        
        // Set battery commands
        if (command.includes("set") && command.includes("battery")) {
            // Pattern: "set drone X battery to Y% at TP Z" or "set drone X battery to Y% at timepoint Z"
            const match = command.match(/set drone (\d+) battery to (\d+\.?\d*)%?\s+at\s+(?:tp|timepoint)\s*(\d+)/);
            if (match) {
                const droneId = parseInt(match[1]);
                const battery = parseFloat(match[2]);
                const timepoint = parseInt(match[3]);
                await setDroneBattery(droneId, battery, timepoint);
                return `Set drone ${droneId} battery to ${battery}% at timepoint ${timepoint}`;
            }
        }
        
        // Get battery commands
        if (command.includes("battery") && (command.includes("percentage") || command.includes("get") || command.includes("what"))) {
            // Pattern: "drone X battery at TP Y" or "get drone X battery at timepoint Y"
            const match = command.match(/drone (\d+) battery.*?(?:at\s+(?:tp|timepoint)\s*(\d+))/);
            if (match) {
                const droneId = parseInt(match[1]);
                const timepoint = parseInt(match[2]);
                await getDroneBattery(droneId, timepoint);
                return `Checking drone ${droneId} battery at timepoint ${timepoint}...`;
            }
        }
        
        // Assign to swarm commands
        if (command.includes("assign") && command.includes("swarm")) {
            // Pattern: "assign drone X to swarm Y"
            const match = command.match(/assign drone (\d+) to swarm (\d+)/);
            if (match) {
                const droneId = parseInt(match[1]);
                const swarmId = parseInt(match[2]);
                await assignDroneToSwarm(droneId, swarmId);
                return `Assigned drone ${droneId} to swarm ${swarmId}`;
            }
        }
        
        // If no match, return error
        return "Command not recognized. Try commands like: 'spawn drone at 10,20,30', 'set drone 3 battery to 45%', 'assign drone 2 to swarm 1'";
        
    } catch (error) {
        console.error("Error executing AI command:", error);
        return `Error: ${error}`;
    }
}

// ==================== EXAMPLE USAGE ====================

/*
// After Unity loads, initialize the bridge:
createUnityInstance(canvas, config, (progress) => {
    // Loading progress
}).then((instance) => {
    unityInstance = instance;
    initUnityBridge(instance);
    
    // Now you can call Unity functions:
    spawnDrone(10, 20, 30);
    setDroneBattery(1, 45, 5);
    getDroneBattery(4, 3);
    assignDroneToSwarm(2, 1);
});

// Or use the AI command parser:
executeAICommand("spawn drone at 10,20,30");
executeAICommand("set drone 1 battery to 45% at TP 3");
executeAICommand("drone 4 battery percentage at TP 3");
executeAICommand("assign drone 2 to swarm 1");
*/

// Export functions if using modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initUnityBridge,
        spawnDrone,
        setDroneBattery,
        getDroneBattery,
        assignDroneToSwarm,
        selectDrone,
        startSimulation,
        pauseSimulation,
        resumeSimulation,
        resetSimulation,
        togglePaths,
        toggleDetectionRange,
        isolateDrone,
        executeAICommand
    };
}
