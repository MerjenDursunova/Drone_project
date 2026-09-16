// app.js - Simplified version without async/await
class DroneSystem {
    constructor() {
        this.currentTimePoint = 0;
        this.selectedDroneId = null;
        this.isUnityReady = false;
        this.unityInstance = null;

        // Add CSV data manager (for initial load only)
        this.csvManager = new CSVDataManager();
        
        // Add runtime data store (SINGLE SOURCE OF TRUTH!)
        this.runtimeStore = new RuntimeDataStore();

        // Set global reference immediately
        window.droneSystem = this;

        this.webVisualizer = new WebDroneVisualizer();
        this.setupUnityCommunication();
        this.setupEventListeners();
        this.initializeUnity();

        // Load CSV data but don't wait for it
        this.loadCSVData();
        
        // Initialize AI Drone Controller after a short delay to ensure CSV is loaded
        setTimeout(() => {
            this.aiController = new AIDroneController(this);
            window.aiController = this.aiController;
            console.log('AI Drone Controller ready');
        }, 2000);
    }

    async loadCSVData() {
        try {
            await this.csvManager.loadCSVData();
            console.log('CSV data loading completed');
            
            // Initialize runtime store with CSV data (ONE-TIME LOAD)
            const csvData = this.csvManager.getAllDroneData();
            this.runtimeStore.initializeFromCSV(csvData);
            console.log('✅ Runtime store initialized from CSV');
            
            // Initialize drone data display
            if (window.DroneDataDisplay) {
                window.droneDataDisplay = new DroneDataDisplay('droneDataDisplay');
                window.droneDataDisplay.initialize(this.runtimeStore);
                console.log('✅ Drone data display initialized');
            }
        } catch (error) {
            console.error('Failed to load CSV data:', error);
        }
    }

    setupUnityCommunication() {
        window.droneDataHandler = (data) => {
            console.log('Drone data received from Unity:', data);
            this.updateDroneInfo(data);
            this.createPropertyEditor(data);
            this.webVisualizer.updateFromUnityData(data);
        };

        window.timePointUpdateHandler = (timePoint) => {
            this.updateTimePointDisplay(timePoint);
        };
    }

    setupEventListeners() {
        const slider = document.getElementById('timePointSlider');
        if (slider) {
            slider.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                this.setTimePoint(value);
            });
        }

        // Reset button event listener
        const resetBtn = document.getElementById('resetSimulationBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetSimulation();
            });
        }
    }

    initializeUnity() {
        console.log("Starting Unity initialization...");
        
        // First, ensure the container exists
        const unityContainer = document.getElementById('unityContainer');
        if (!unityContainer) {
            console.error('Unity container not found!');
            this.fallbackToWebVisualization();
            return;
        }

        // Clear any existing canvas first
        while (unityContainer.firstChild) {
            unityContainer.removeChild(unityContainer.firstChild);
        }

        // Create canvas with proper ID and styles
        const canvas = document.createElement("canvas");
        canvas.id = "unity-canvas";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        unityContainer.appendChild(canvas);

        this.updateConnectionStatus('Loading Unity build...', 'loading');

        const loadTimeout = setTimeout(() => {
            console.log("Unity load timeout - using fallback");
            this.fallbackToWebVisualization();
        }, 10000); // Reduced timeout to 10 seconds

        // Ensure the Unity loader is available
        if (typeof createUnityInstance === 'undefined') {
            console.error('Unity loader not found!');
            this.fallbackToWebVisualization();
            return;
        }

        try {
            const config = {
                dataUrl: "Build/webgl.data",
                frameworkUrl: "Build/webgl.framework.js",
                codeUrl: "Build/webgl.wasm",
                streamingAssetsUrl: "StreamingAssets",
                companyName: "DefaultCompany",
                productName: "DroneSwarm",
                productVersion: "1.0",
                matchWebGLToCanvasSize: true,
                devicePixelRatio: 1
            };

            console.log('Creating Unity instance with config:', config);

            window.createUnityInstance(canvas, config)
                .then((instance) => {
                    clearTimeout(loadTimeout);
                    console.log('Unity instance created successfully');
                    this.unityInstance = instance;
                    this.isUnityReady = true;
                    this.updateConnectionStatus('Connected to Unity', 'connected');

                    const loadingOverlay = document.getElementById('unityLoading');
                    if (loadingOverlay) {
                        loadingOverlay.style.display = 'none';
                    }

                    // Hide web visualizer if Unity is working
                    if (this.webVisualizer) {
                        this.webVisualizer.hide();
                    }
                })
                .catch((error) => {
                    clearTimeout(loadTimeout);
                    console.error('Unity initialization failed:', error);
                    this.fallbackToWebVisualization();
                });
        } catch (error) {
            clearTimeout(loadTimeout);
            console.error('Error during Unity setup:', error);
            this.fallbackToWebVisualization();
        }
    }

    fallbackToWebVisualization() {
        console.log('Falling back to WebGL visualization');
        this.isUnityReady = false;
        
        // Show the web visualizer
        if (this.webVisualizer) {
            this.webVisualizer.show();
            this.updateConnectionStatus('Using WebGL fallback visualization', 'warning');
        } else {
            console.error('Web visualizer not available');
            this.updateConnectionStatus('Failed to load visualization', 'error');
        }
        
        // Hide Unity loading overlay if it exists
        const loadingOverlay = document.getElementById('unityLoading');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
        
        // Show the web canvas
        const webCanvas = document.getElementById('webDroneCanvas');
        if (webCanvas) {
            webCanvas.style.display = 'block';
        }
    }

    updateConnectionStatus(message, status) {
        const statusElement = document.getElementById('connectionStatus');
        const statusIndicator = document.querySelector('.status-dot');
        const statusText = document.querySelector('.status-text');

        if (statusElement) statusElement.textContent = message;
        if (statusIndicator && statusText) {
            statusIndicator.className = 'status-dot';
            if (status === 'connected') {
                statusIndicator.classList.add('connected');
                statusText.textContent = 'Connected';
            } else if (status === 'error') {
                statusIndicator.classList.add('error');
                statusText.textContent = 'Error';
            } else {
                statusText.textContent = 'Connecting...';
            }
        }
    }

    resetSimulation() {
        console.log("Reset Simulation clicked");

        if (this.unityInstance && this.isUnityReady) {
            this.unityInstance.SendMessage('DroneManagerWeb', 'ResetSimulation');
            document.getElementById('simulationStatus').textContent = 'Simulation reset - Ready to start';
            console.log("Sent reset command to Unity");
        } else {
            console.log("Unity not ready, cannot reset simulation");
            document.getElementById('simulationStatus').textContent = 'Unity not connected';
        }
    }

    setTimePoint(timePoint) {
        this.currentTimePoint = timePoint;
        this.updateTimePointDisplay(timePoint);

        if (this.unityInstance && this.isUnityReady) {
            this.unityInstance.SendMessage('DroneManagerWeb', 'SetTimePoint', timePoint.toString());
            console.log(`Sent time point to Unity: ${timePoint}`);
        }
    }

    selectDrone(droneId) {
        this.selectedDroneId = droneId;
        this.updateDroneButtonStates(droneId);

        if (this.unityInstance && this.isUnityReady) {
            this.unityInstance.SendMessage('DroneManagerWeb', 'WebSelectDrone', droneId.toString());
            console.log(`Sent drone selection to Unity: ${droneId}`);
        } else {
            this.webVisualizer.highlightDrone(droneId);
        }
    }

    modifyDroneProperty(property, value) {
        if (this.selectedDroneId === null) {
            alert('Please select a drone first');
            return;
        }

        const modification = {
            droneId: this.selectedDroneId,
            timePoint: this.currentTimePoint,
            property: property,
            value: value
        };

        if (this.unityInstance && this.isUnityReady) {
            this.unityInstance.SendMessage('DroneManagerWeb', 'ModifyDroneData', JSON.stringify(modification));
        }
    }

    updateTimePointDisplay(timePoint) {
        const valueElement = document.getElementById('timePointValue');
        const slider = document.getElementById('timePointSlider');
        if (valueElement) valueElement.textContent = timePoint.toString();
        if (slider) slider.value = timePoint.toString();
    }

    updateDroneButtonStates(selectedDroneId) {
        document.querySelectorAll('.drone-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const selectedBtn = document.querySelector(`.drone-btn[onclick="selectDrone(${selectedDroneId})"]`);
        if (selectedBtn) {
            selectedBtn.classList.add('active');
        }
    }

    updateDroneInfo(data) {
        const infoDiv = document.getElementById('droneInfo');
        if (!infoDiv) return;

        infoDiv.innerHTML = `
            <h4>Drone ${data.droneId} - ${data.state}</h4>
            <div class="info-grid">
                <div class="info-group">
                    <label>Position:</label>
                    <div>X: ${data.position.x.toFixed(2)}</div>
                    <div>Y: ${data.position.y.toFixed(2)}</div>
                    <div>Z: ${data.position.z.toFixed(2)}</div>
                </div>
                <div class="info-group">
                    <label>Rotation:</label>
                    <div>X: ${data.rotation.x.toFixed(1)}°</div>
                    <div>Y: ${data.rotation.y.toFixed(1)}°</div>
                    <div>Z: ${data.rotation.z.toFixed(1)}°</div>
                </div>
                <div class="info-group">
                    <label>Battery:</label>
                    <div>${data.battery}%</div>
                </div>
            </div>
        `;
    }

    createPropertyEditor(data) {
        const editorPanel = document.getElementById('editorPanel');
        if (!editorPanel) return;

        editorPanel.innerHTML = `
            <h4>Edit Drone ${data.droneId}</h4>
            <div class="property-group">
                <label>Position X:</label>
                <input type="number" step="0.1" value="${data.position.x.toFixed(2)}" 
                    onchange="droneSystem.modifyDroneProperty('positionX', parseFloat(this.value))">
            </div>
            <div class="property-group">
                <label>Position Y:</label>
                <input type="number" step="0.1" value="${data.position.y.toFixed(2)}" 
                    onchange="droneSystem.modifyDroneProperty('positionY', parseFloat(this.value))">
            </div>
            <div class="property-group">
                <label>Position Z:</label>
                <input type="number" step="0.1" value="${data.position.z.toFixed(2)}" 
                    onchange="droneSystem.modifyDroneProperty('positionZ', parseFloat(this.value))">
            </div>
            <div class="property-group">
                <label>Battery %:</label>
                <input type="number" min="0" max="100" value="${data.battery}" 
                    onchange="droneSystem.modifyDroneProperty('battery', parseInt(this.value))">
            </div>
        `;
    }
}

// CSV Data Manager - Updated for drones1.csv format
class CSVDataManager {

    getStatus() {
        if (!window.droneSystem) return 'Drone system not initialized';
        if (!this.isLoaded) return 'CSV data loading...';
        return `CSV data loaded: ${this.droneData.length} records`;
    }
    constructor() {
        this.droneData = null;
        this.isLoaded = false;
        this.csvFileName = 'drones1.csv'; // Your actual CSV file
    }

    async loadCSVData() {
        try {
            console.log('Loading drone data from CSV:', this.csvFileName);

            const response = await fetch(this.csvFileName);

            if (!response.ok) {
                throw new Error(`Failed to load CSV: ${response.status}`);
            }

            const csvText = await response.text();
            console.log('CSV file loaded, text length:', csvText.length);
            
            this.droneData = this.parseCSV(csvText);
            this.isLoaded = true;

            console.log('CSV data loaded successfully. Records:', this.droneData.length);
            console.log('Sample data:', this.droneData.slice(0, 2));
            console.log('Available columns:', this.droneData.length > 0 ? Object.keys(this.droneData[0]) : 'none');
            
            return this.droneData;

        } catch (error) {
            console.error('Error loading CSV data:', error);
            this.isLoaded = false;
            return null;
        }
    }

    parseCSV(csvText) {
        const lines = csvText.split('\n').filter(line => line.trim() !== '');
        const headers = lines[0].split(',').map(header => header.trim());

        const data = [];

        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);
            const entry = {};

            headers.forEach((header, index) => {
                if (index < values.length) {
                    let value = values[index].trim();

                    // Convert numeric values
                    if (this.isNumeric(value)) {
                        value = parseFloat(value);
                    }
                    // Convert boolean-like values
                    else if (value.toLowerCase() === 'yes') {
                        value = true;
                    }
                    else if (value.toLowerCase() === 'no') {
                        value = false;
                    }

                    entry[header] = value;
                }
            });

            data.push(entry);
        }

        return data;
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current);
        return result;
    }

    isNumeric(value) {
        return !isNaN(value) && !isNaN(parseFloat(value));
    }

    // Convert TimePoint from "TP1" to number 1
    parseTimePoint(timePointStr) {
        const match = timePointStr.match(/TP(\d+)/);
        return match ? parseInt(match[1]) : null;
    }

    // Query methods for your specific CSV format
    getDroneDataAtTimepoint(droneId, timepoint) {
        if (!this.isLoaded) return null;

        const targetTimepoint = `TP${timepoint}`;

        return this.droneData.find(entry =>
            entry.DroneID === droneId && entry.TimePoint === targetTimepoint
        );
    }

    getDroneBattery(droneId, timepoint) {
        const data = this.getDroneDataAtTimepoint(droneId, timepoint);
        return data ? data['Battery Percentage'] : null;
    }

    getDronePosition(droneId, timepoint) {
        const data = this.getDroneDataAtTimepoint(droneId, timepoint);
        return data ? {
            x: data.PositionX,
            y: data.PositionY,
            z: data.PositionZ
        } : null;
    }

    getDroneState(droneId, timepoint) {
        const data = this.getDroneDataAtTimepoint(droneId, timepoint);
        return data ? data.State : null;
    }

    // Statistics methods
    calculateDroneDistance(droneId) {
        if (!this.isLoaded) return null;

        const droneEntries = this.droneData.filter(entry => entry.DroneID === droneId);
        let totalDistance = 0;

        for (let i = 1; i < droneEntries.length; i++) {
            const prev = droneEntries[i - 1];
            const curr = droneEntries[i];

            const dx = curr.PositionX - prev.PositionX;
            const dy = curr.PositionY - prev.PositionY;
            const dz = curr.PositionZ - prev.PositionZ;

            totalDistance += Math.sqrt(dx * dx + dy * dy + dz * dz);
        }

        return totalDistance;
    }

    getDroneWithLongestDistance() {
        if (!this.isLoaded) return null;

        const droneIds = [...new Set(this.droneData.map(entry => entry.DroneID))];
        let maxDistance = -1;
        let maxDrone = null;

        droneIds.forEach(droneId => {
            const distance = this.calculateDroneDistance(droneId);
            if (distance > maxDistance) {
                maxDistance = distance;
                maxDrone = droneId;
            }
        });

        return { droneId: maxDrone, distance: maxDistance };
    }

    getAllDroneData() {
        return this.isLoaded ? this.droneData : null;
    }

    // Get all timepoints for a specific drone
    getDroneTimepoints(droneId) {
        if (!this.isLoaded) return null;

        return this.droneData
            .filter(entry => entry.DroneID === droneId)
            .map(entry => entry.TimePoint);
    }

    // Get summary statistics
    getDroneSummary(droneId) {
        if (!this.isLoaded) return null;

        const droneEntries = this.droneData.filter(entry => entry.DroneID === droneId);
        const states = [...new Set(droneEntries.map(entry => entry.State))];
        const batteryRange = {
            min: Math.min(...droneEntries.map(entry => entry['Battery Percentage'])),
            max: Math.max(...droneEntries.map(entry => entry['Battery Percentage']))
        };

        return {
            droneId,
            totalTimepoints: droneEntries.length,
            states: states,
            batteryRange: batteryRange,
            totalDistance: this.calculateDroneDistance(droneId)
        };
    }
}

class WebDroneVisualizer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.drones = []; // Array of Three.js drone objects
        this.droneMap = new Map(); // droneId -> droneObject mapping
        this.isVisible = true;
        this.initThreeJS();
        this.createDemoDrones();
        this.animate();
    }

    initThreeJS() {
        const canvas = document.getElementById('webDroneCanvas');
        if (!canvas) return;

        this.scene = new THREE.Scene();
        const container = document.getElementById('unityContainer');
        const width = container?.clientWidth || 800;
        const height = container?.clientHeight || 600;

        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });

        this.renderer.setSize(width, height);
        this.renderer.setClearColor(0x000000);
        this.camera.position.z = 15;

        const ambientLight = new THREE.AmbientLight(0x404040);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(1, 1, 1);
        this.scene.add(directionalLight);
    }

    createDemoDrones() {
        if (!this.scene) return;

        for (let i = 0; i < 4; i++) {
            const droneId = i + 1;
            const droneGroup = this.createDroneObject(droneId);

            droneGroup.position.set(
                (i % 2) * 8 - 4,
                Math.floor(i / 2) * 6 - 3,
                0
            );

            this.drones.push(droneGroup);
            this.droneMap.set(droneId, droneGroup);
            this.scene.add(droneGroup);
        }
    }
    
    /**
     * Create a visual drone object
     */
    createDroneObject(droneId) {
        const droneGroup = new THREE.Group();
        droneGroup.userData.droneId = droneId;

        // Main body
        const geometry = new THREE.BoxGeometry(1, 0.2, 1);
        const material = new THREE.MeshPhongMaterial({
            color: this.getDroneColor(droneId),
            transparent: true,
            opacity: 0.8
        });
        const body = new THREE.Mesh(geometry, material);
        droneGroup.add(body);
        
        // Add propeller indicators
        const propGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 8);
        const propMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
        
        const positions = [
            { x: 0.5, y: 0.15, z: 0.5 },
            { x: -0.5, y: 0.15, z: 0.5 },
            { x: 0.5, y: 0.15, z: -0.5 },
            { x: -0.5, y: 0.15, z: -0.5 }
        ];
        
        positions.forEach(pos => {
            const prop = new THREE.Mesh(propGeometry, propMaterial);
            prop.position.set(pos.x, pos.y, pos.z);
            droneGroup.add(prop);
        });
        
        return droneGroup;
    }
    
    /**
     * Add a new drone to the visualization
     */
    addDrone(droneData) {
        if (!this.scene) return;
        if (this.droneMap.has(droneData.id)) {
            console.warn(`Drone ${droneData.id} already exists in visualizer`);
            return;
        }
        
        const droneGroup = this.createDroneObject(droneData.id);
        droneGroup.position.set(
            droneData.position.x / 10, // Scale down for visualization
            droneData.position.y / 10,
            droneData.position.z / 10
        );
        
        this.drones.push(droneGroup);
        this.droneMap.set(droneData.id, droneGroup);
        this.scene.add(droneGroup);
        
        console.log(`Added drone ${droneData.id} to visualizer at position (${droneData.position.x}, ${droneData.position.y}, ${droneData.position.z})`);
    }
    
    /**
     * Remove a drone from the visualization
     */
    removeDrone(droneId) {
        if (!this.scene) return;
        if (!this.droneMap.has(droneId)) {
            console.warn(`Drone ${droneId} not found in visualizer`);
            return;
        }
        
        const droneGroup = this.droneMap.get(droneId);
        this.scene.remove(droneGroup);
        
        // Clean up geometry and materials
        droneGroup.traverse(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) {
                    obj.material.forEach(mat => mat.dispose());
                } else {
                    obj.material.dispose();
                }
            }
        });
        
        this.droneMap.delete(droneId);
        const index = this.drones.findIndex(d => d.userData.droneId === droneId);
        if (index > -1) {
            this.drones.splice(index, 1);
        }
        
        console.log(`Removed drone ${droneId} from visualizer`);
    }
    
    /**
     * Update drone state
     */
    updateDrone(droneId, droneData) {
        if (!this.droneMap.has(droneId)) return;
        
        const droneGroup = this.droneMap.get(droneId);
        
        // Update position if provided
        if (droneData.position) {
            droneGroup.position.set(
                droneData.position.x / 10,
                droneData.position.y / 10,
                droneData.position.z / 10
            );
        }
        
        // Update color based on battery
        if (droneData.battery !== undefined) {
            const body = droneGroup.children[0];
            if (body && body.material) {
                // Change opacity based on battery
                body.material.opacity = 0.5 + (droneData.battery / 200);
            }
        }
    }
    
    /**
     * Update drone position
     */
    updateDronePosition(droneId, position) {
        if (!this.droneMap.has(droneId)) return;
        
        const droneGroup = this.droneMap.get(droneId);
        droneGroup.position.set(
            position.x / 10,
            position.y / 10,
            position.z / 10
        );
    }

    getDroneColor(droneId) {
        const colors = [
            0xff4444, 0x44ff44, 0x4444ff, 0xffff44,
            0xff44ff, 0x44ffff, 0xffaa44, 0xaaff44,
            0xff8888, 0x88ff88, 0x8888ff, 0xffff88
        ];
        return colors[(droneId - 1) % colors.length] || 0x888888;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.scene && this.camera && this.renderer && this.isVisible) {
            this.drones.forEach((drone, index) => {
                const time = Date.now() * 0.001;
                drone.rotation.y = time * 0.5;
                drone.position.y = Math.sin(time + index) * 0.5;
            });

            this.renderer.render(this.scene, this.camera);
        }
    }

    startSimulation() {
        console.log("Start Simulation clicked");

        if (this.unityInstance && this.isUnityReady) {
            this.unityInstance.SendMessage('DroneManagerWeb', 'StartSimulation');
            document.getElementById('simulationStatus').textContent = 'Simulation running...';
            console.log("Sent start command to Unity");
        } else {
            console.log("Unity not ready, cannot start simulation");
            document.getElementById('simulationStatus').textContent = 'Unity not connected';
        }
    }

    updateFromUnityData(data) {
        if (this.drones[data.droneId - 1]) {
            const drone = this.drones[data.droneId - 1];
            drone.position.set(data.position.x, data.position.y, data.position.z);
        }
    }

    highlightDrone(droneId) {
        this.drones.forEach((drone, index) => {
            const body = drone.children[0];
            const material = body.material;
            material.emissive.setHex(index + 1 === droneId ? 0x333300 : 0x000000);
        });
    }

    show() {
        this.isVisible = true;
        const canvas = document.getElementById('webDroneCanvas');
        if (canvas) canvas.style.display = 'block';
    }

    hide() {
        this.isVisible = false;
        const canvas = document.getElementById('webDroneCanvas');
        if (canvas) canvas.style.display = 'none';
    }
}

// Chatbox functionality - FINAL CORRECTED VERSION
function sendMessage() {
    const chatInput = document.getElementById('chatInput');
    const chatMessages = document.getElementById('chatMessages');
    const message = chatInput.value.trim();

    if (message === '') return;

    // Add user message
    const userMessageDiv = document.createElement('div');
    userMessageDiv.className = 'message user-message';
    userMessageDiv.innerHTML = `
        <div class="message-content">${message}</div>
        <div class="message-time">${new Date().toLocaleTimeString()}</div>
    `;
    chatMessages.appendChild(userMessageDiv);

    // Clear input
    chatInput.value = '';

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Show a temporary "thinking" message while we call the API
    const thinkingDiv = document.createElement('div');
    thinkingDiv.className = 'message bot-message thinking';
    thinkingDiv.innerHTML = `
        <div class="message-content">Thinking...</div>
        <div class="message-time">${new Date().toLocaleTimeString()}</div>
    `;
    chatMessages.appendChild(thinkingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Call OpenRouter
    (async () => {
        try {
            const reply = await fetchOpenRouterReply(message);
            // Replace thinking with actual reply
            thinkingDiv.classList.remove('thinking');
            thinkingDiv.innerHTML = `
                <div class="message-content">${escapeHtml(reply)}</div>
                <div class="message-time">${new Date().toLocaleTimeString()}</div>
            `;
            chatMessages.scrollTop = chatMessages.scrollHeight;
        } catch (err) {
            console.error('Chat error', err);
            thinkingDiv.classList.remove('thinking');
            thinkingDiv.innerHTML = `
                <div class="message-content">Error: ${escapeHtml(err.message || String(err))}</div>
                <div class="message-time">${new Date().toLocaleTimeString()}</div>
            `;
        }
    })();
}

function handleChatInputKeypress(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        sendMessage();
    }
}

// CORRECTED: Proper chat input event listener setup
function setupChatEventListeners() {
    const chatInput = document.getElementById('chatInput');

    if (chatInput) {
        console.log('Chat input found, setting up listeners');

        // Force the input to be on top and interactive
        chatInput.style.position = 'relative';
        chatInput.style.zIndex = '1002';
        chatInput.style.pointerEvents = 'auto';

        // Remove any existing event listeners first
        const newInput = chatInput.cloneNode(true);
        chatInput.parentNode.replaceChild(newInput, chatInput);

        // Add new event listener for Enter key
        newInput.addEventListener('keypress', handleChatInputKeypress);
        newInput.addEventListener('focus', () => {
            console.log('Chat input focused');
            newInput.style.borderColor = '#4fc3f7';
        });

        // Ensure the input is enabled and focusable
        newInput.disabled = false;
        newInput.readOnly = false;

        // Focus the input for better UX
        setTimeout(() => {
            newInput.focus();
            console.log('Attempted to focus chat input');
        }, 100);
    } else {
        console.error('Chat input element not found!');
    }
}

// Prevent Unity/global handlers from stealing keyboard events when an input has focus.
// Registers capture-phase listeners that stop propagation to other handlers (like Unity's)
// while allowing the native input behavior.
function protectInputFromGlobalKeyHandlers() {
    const capturer = (e) => {
        try {
            const target = e.target || e.srcElement;
            if (!target) return;

            const tag = target.tagName && target.tagName.toLowerCase();
            const isEditable = target.isContentEditable;

            if (tag === 'input' || tag === 'textarea' || tag === 'select' || isEditable) {
                // Stop other listeners (including Unity/Emscripten handlers) from receiving the event
                // but do not call preventDefault — we want the input to behave normally.
                e.stopImmediatePropagation();
            }
        } catch (err) {
            // swallow errors — this handler must be lightweight
            console.warn('Key capture handler error', err);
        }
    };

    // Use capture phase so we run before other listeners added in bubble phase
    window.addEventListener('keydown', capturer, true);
    window.addEventListener('keypress', capturer, true);
    window.addEventListener('keyup', capturer, true);
}

// Create an isolated chat iframe to avoid Unity/WebGL global handlers stealing keyboard events.
// The iframe runs the chat input UI and posts messages to the parent. The parent does the API calls
// and posts replies back into the iframe. This prevents Unity's event handlers from intercepting keystrokes.
function createChatIframe() {
    const chatBox = document.querySelector('.chatbox');
    if (!chatBox) return null;

    // Hide existing chat input elements (we'll keep them as fallback)
    const existingMessages = document.getElementById('chatMessages');
    const existingInput = document.getElementById('chatInput');
    if (existingMessages) existingMessages.style.display = 'none';
    if (existingInput) existingInput.style.display = 'none';

    // Create iframe
    const iframe = document.createElement('iframe');
    iframe.style.width = '100%';
    iframe.style.height = '260px';
    iframe.style.border = '1px solid #444';
    iframe.style.borderRadius = '6px';
    iframe.style.background = '#111';
    iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts');

    // Build srcdoc for the iframe UI
    const srcdoc = `<!doctype html>
<html><head><meta charset="utf-8"><style>
body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#fff;background:#1a1a1a}
#chatMessages{height:200px;overflow:auto;padding:8px}
#chatInput{width:100%;box-sizing:border-box;padding:8px;border:1px solid #444;border-radius:4px;background:#0f0f0f;color:#fff}
.message{margin-bottom:6px}
.user{color:#9fe0ff;text-align:right}
.bot{color:#ddd;text-align:left}
</style></head><body>
<div id="chatMessages" tabindex="0"></div>
<input id="chatInput" type="text" placeholder="Type a message and press Enter..." />
<script>
    const parentWindow = window.parent;
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    function appendMessage(text, cls){
        const d = document.createElement('div'); d.className='message '+cls; d.textContent=text; chatMessages.appendChild(d); chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    chatInput.addEventListener('keypress', (e)=>{
        if(e.key==='Enter'){
            const msg = chatInput.value.trim(); if(!msg) return; appendMessage(msg,'user'); parentWindow.postMessage({type:'chat-send', text: msg}, '*'); chatInput.value='';
        }
    });
    window.addEventListener('message', (ev)=>{
        try{
            const data = ev.data || {};
            if(data && data.type==='chat-reply' && typeof data.text==='string'){
                appendMessage(data.text,'bot');
            }
        }catch(e){console.warn(e)}
    });
    // focus input for convenience
    setTimeout(()=>{chatInput.focus();},200);
</script></body></html>`;

    iframe.srcdoc = srcdoc;
    chatBox.appendChild(iframe);

    // Parent message handler will be installed below; return iframe for reference
    return { iframe, existingMessages, existingInput };
}

// Handle messages coming from the chat iframe
function setupParentMessageHandler(iframeRef) {
    if (!iframeRef || !iframeRef.iframe) return;
    window.addEventListener('message', async (ev) => {
        // Only accept messages from the iframe window we created
        if (ev.source !== iframeRef.iframe.contentWindow) return;
        const data = ev.data || {};
        if (data.type === 'chat-send' && typeof data.text === 'string') {
            const userMsg = data.text;
            try {
                // Post a 'thinking' placeholder first
                iframeRef.iframe.contentWindow.postMessage({ type: 'chat-reply', text: 'Thinking...' }, '*');
                const reply = await fetchOpenRouterReply(userMsg).catch((err) => ({ error: err.message || String(err) }));
                const replyText = reply && reply.error ? `Error: ${reply.error}` : (typeof reply === 'string' ? reply : JSON.stringify(reply));
                iframeRef.iframe.contentWindow.postMessage({ type: 'chat-reply', text: replyText }, '*');
            } catch (err) {
                iframeRef.iframe.contentWindow.postMessage({ type: 'chat-reply', text: 'Error: ' + (err.message || String(err)) }, '*');
            }
        }
    });
}

function selectDrone(id) {
    droneSystem.selectDrone(id);
}

// Global initialization - SINGLE DOMContentLoaded handler
// Global initialization - SINGLE DOMContentLoaded handler
window.addEventListener('DOMContentLoaded', function () {
    console.log('DOM loaded, initializing drone system and chat');

    // Prevent global Unity/Framework handlers from intercepting keystrokes intended for inputs
    protectInputFromGlobalKeyHandlers();

    // Initialize drone system FIRST
    droneSystem = new DroneSystem();

    // Setup chat listeners AFTER a delay to ensure droneSystem is ready
    setTimeout(() => {
        setupChatEventListeners();

        // Try to create isolated iframe-based chat to avoid Unity stealing keyboard events.
        try {
            const iframeRef = createChatIframe();
            if (iframeRef) setupParentMessageHandler(iframeRef);
        } catch (err) {
            console.warn('Creating chat iframe failed, falling back to in-page chat:', err);
        }
    }, 1000);
});
// Also try to set up chat listeners after a short delay as backup
setTimeout(setupChatEventListeners, 100);

// Placeholder configuration
const OPENROUTER_API_KEY = "YourOpenRouterAPIKeyHere";
const OPENROUTER_MODEL = "qwen/qwen3-vl-235b-a22b-thinking";

// Conversation history
let conversationHistory = [];

async function fetchOpenRouterReply(userMessage) {
    if (!OPENROUTER_API_KEY || !OPENROUTER_MODEL) {
        throw new Error('OPENROUTER_API_KEY and OPENROUTER_MODEL must be set in app.js');
    }

    
    
    // Check if this is a command that should be executed directly
    if (window.droneSystem && window.droneSystem.aiController) {
        const commandKeywords = ['spawn', 'create', 'add', 'despawn', 'delete', 'remove', 'destroy',
                                 'set', 'change', 'update', 'move', 'assign', 'position', 'battery',
                                 'detection', 'velocity', 'swarm', 'task', 'state', 'list', 'status'];
        
        const lowerMsg = userMessage.toLowerCase();
        const isCommand = commandKeywords.some(kw => lowerMsg.includes(kw)) && 
                         (lowerMsg.includes('drone') || lowerMsg.includes('all'));
        
        if (isCommand) {
            try {
                let result;
try {
    result = await window.droneSystem.aiController.parseAndExecute(userMessage);
} catch (error) {
    console.error('Error in parseAndExecute:', error);
    result = {
        success: false,
        message: `Command execution failed: ${error.message}`
    };
}

// Safety check
if (!result) {
    result = {
        success: false,
        message: 'Command returned no response'
    };
}
                
                if (result.success) {
                    if (window.droneSystem && window.droneSystem.aiController) {
        window.droneSystem.aiController.refreshDisplay();
    }
                    let response = result.message;
                    
                    // Add detailed information based on action
                    if (result.action === 'spawn' && result.data) {
                        response += `\n\nDrone Details:\n- ID: ${result.data.id}\n- Position: (${result.data.position.x}, ${result.data.position.y}, ${result.data.position.z})\n- Battery: ${result.data.battery}%\n- State: ${result.data.state}\n- Swarm ID: ${result.data.swarmId}\n- Detection Range: ${result.data.detectionRange}`;
                    } else if (result.action === 'list_drones' && result.data) {
                        response += `\n\nActive Drones (${result.data.count}):\n`;
                        result.data.drones.forEach(d => {
                            response += `- Drone ${d.id}: ${d.state} | Battery: ${d.battery}% | Swarm: ${d.swarmId} | Task: ${d.taskId}\n`;
                        });
                    } else if (result.action === 'drone_status' && result.data) {
                        response += `\n\nDrone ${result.data.id} Status:\n- State: ${result.data.state}\n- Battery: ${result.data.battery}%\n- Position: (${result.data.position.x}, ${result.data.position.y}, ${result.data.position.z})\n- Velocity: (${result.data.velocity.x}, ${result.data.velocity.y}, ${result.data.velocity.z})\n- Swarm: ${result.data.swarmId}\n- Task: ${result.data.taskId}\n- Detection Range: ${result.data.detectionRange}\n- Signal Intensity: ${result.data.signalIntensity}`;
                    }
                    
                    return response;
                } else {
                    return `Command failed: ${result.message}`;
                }
            } catch (error) {
                console.error('AI Controller error:', error);
                return `Error executing command: ${error.message}`;
            }
        }
    }

    // Get enhanced CSV data context with safe access
    let csvContext = '';
    let hasCSVData = false;

    try {
        if (window.droneSystem && window.droneSystem.csvManager) {
            if (window.droneSystem.csvManager.isLoaded) {
                hasCSVData = true;
                const csvData = window.droneSystem.csvManager.getAllDroneData();
                csvContext = `CSV Data Context: Available drone data with ${csvData.length} entries. `;

                // Add sample data structure
                if (csvData.length > 0) {
                    const sample = csvData[0];
                    csvContext += `Columns available: ${Object.keys(sample).join(', ')}. `;

                    // Add some statistics
                    const droneIds = [...new Set(csvData.map(entry => entry.DroneID))];
                    const timepoints = [...new Set(csvData.map(entry => entry.TimePoint))];
                    csvContext += `Data covers ${droneIds.length} drones (${droneIds.join(', ')}) over ${timepoints.length} timepoints (${timepoints.join(', ')}). `;
                }

                // Test if we can answer the user's question directly
                // Match patterns like "battery of drone 1 at TP2" or "drone 1 battery at timepoint 2"
                const batteryMatch = userMessage.match(/battery.*?drone\s*(\d+).*?(?:TP|timepoint\s*)(\d+)/i) ||
                                    userMessage.match(/drone\s*(\d+).*?battery.*?(?:TP|timepoint\s*)(\d+)/i);
                if (batteryMatch) {
                    const droneId = parseInt(batteryMatch[1]);
                    const timepoint = parseInt(batteryMatch[2]);
                    const battery = window.droneSystem.csvManager.getDroneBattery(droneId, timepoint);

                    if (battery !== null) {
                        csvContext += ` DIRECT_ANSWER: The battery percentage of drone ${droneId} at timepoint ${timepoint} is ${battery}%.`;
                    }
                }

                // Add position query capability
                const positionMatch = userMessage.match(/position.*?drone\s*(\d+).*?(?:TP|timepoint\s*)(\d+)/i) ||
                                     userMessage.match(/drone\s*(\d+).*?position.*?(?:TP|timepoint\s*)(\d+)/i);
                if (positionMatch) {
                    const droneId = parseInt(positionMatch[1]);
                    const timepoint = parseInt(positionMatch[2]);
                    const position = window.droneSystem.csvManager.getDronePosition(droneId, timepoint);

                    if (position !== null) {
                        csvContext += ` DIRECT_ANSWER: Drone ${droneId} at timepoint ${timepoint} position: X=${position.x}, Y=${position.y}, Z=${position.z}.`;
                    }
                }

                // Add state query capability
                const stateMatch = userMessage.match(/state.*?drone\s*(\d+).*?(?:TP|timepoint\s*)(\d+)/i) ||
                                  userMessage.match(/drone\s*(\d+).*?state.*?(?:TP|timepoint\s*)(\d+)/i);
                if (stateMatch) {
                    const droneId = parseInt(stateMatch[1]);
                    const timepoint = parseInt(stateMatch[2]);
                    const state = window.droneSystem.csvManager.getDroneState(droneId, timepoint);

                    if (state !== null) {
                        csvContext += ` DIRECT_ANSWER: Drone ${droneId} at timepoint ${timepoint} state: ${state}.`;
                    }
                }

                // Add swarm query capability
                const swarmMatch = userMessage.match(/swarm.*?(?:TP|timepoint\s*)(\d+)/i) ||
                                  userMessage.match(/(?:TP|timepoint\s*)(\d+).*?swarm/i);
                if (swarmMatch) {
                    const timepoint = parseInt(swarmMatch[1]);
                    const targetTP = `TP${timepoint}`;
                    const dronesInSwarms = csvData.filter(entry => entry.TimePoint === targetTP && entry.SwarmID !== -1);
                    
                    if (dronesInSwarms.length > 0) {
                        const swarmInfo = dronesInSwarms.map(d => `Drone ${d.DroneID} in Swarm ${d.SwarmID}`).join(', ');
                        csvContext += ` DIRECT_ANSWER: At timepoint ${timepoint}: ${swarmInfo}.`;
                    }
                }

                // Add distance calculation capability
                const distanceMatch = userMessage.match(/(?:distance|travel).*?drone\s*(\d+)/i) ||
                                     userMessage.match(/drone\s*(\d+).*?(?:distance|travel)/i);
                if (distanceMatch) {
                    const droneId = parseInt(distanceMatch[1]);
                    const distance = window.droneSystem.csvManager.calculateDroneDistance(droneId);

                    if (distance !== null) {
                        csvContext += ` DIRECT_ANSWER: Drone ${droneId} covered a total distance of ${distance.toFixed(2)} units.`;
                    }
                }

                // Fallback: provide complete data if user mentions a specific drone and timepoint
                const generalMatch = userMessage.match(/drone\s*(\d+).*?(?:TP|timepoint\s*)(\d+)/i) ||
                                    userMessage.match(/(?:TP|timepoint\s*)(\d+).*?drone\s*(\d+)/i);
                if (generalMatch && !batteryMatch && !positionMatch && !stateMatch) {
                    const droneId = parseInt(generalMatch[1]);
                    const timepoint = parseInt(generalMatch[2]);
                    const data = window.droneSystem.csvManager.getDroneDataAtTimepoint(droneId, timepoint);

                    if (data) {
                        csvContext += ` COMPLETE_DATA for Drone ${droneId} at TP${timepoint}: Battery=${data['Battery Percentage']}%, Position=(${data.PositionX}, ${data.PositionY}, ${data.PositionZ}), State=${data.State}, SwarmID=${data.SwarmID}, TaskID=${data.TaskID}, Velocity=(${data.VelocityX}, ${data.VelocityY}, ${data.VelocityZ}), Orientation=(Pitch:${data.Pitch}, Roll:${data.Roll}, Yaw:${data.Yaw}), DetectionRange=${data['Detection Range(Circle)']}, SignalIntensity=${data['Singal Intensity(At most 5)']}, VideoFeedback=${data['Video FeedbackOn']}.`;
                    }
                }
            } else {
                csvContext = 'CSV Data Context: Data is still loading. Please wait a moment and try again. ';
            }
        } else {
            csvContext = 'CSV Data Context: Drone system not fully initialized yet. ';
        }
    } catch (error) {
        console.error('Error accessing CSV data:', error);
        csvContext = 'CSV Data Context: Error accessing data. ';
    }

    // Debug: Log what we're sending to the AI
    console.log('CSV Context being sent to AI:', csvContext);
    console.log('Has CSV Data:', hasCSVData);

    const endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    
    // Add system message with context and drone data structure
    const systemMessage = {
        role: 'system',
        content: `You are an AI assistant helping to control a drone swarm simulation. You guide users through creating and modifying drones interactively.

# DRONE DATA STRUCTURE (Required Format)

When creating or modifying a drone, ensure ALL required fields are present:

## Required Fields:
1. **Position** (x, y, z): Float values, typically 0-100 range
2. **Battery**: Integer 0-100 (percentage)
3. **Swarm ID**: Integer -1 to 3 (-1 = no swarm, 0-3 = swarm number)
4. **Timepoint**: Integer (TP1, TP2, etc.) - If not specified, apply to all timepoints

## Optional Fields (use defaults if not provided):
- **State**: String - "Hovering", "Attacking", "Returning", "Scouting" (default: "Hovering")
- **Detection Range**: Float 0-100 meters (default: 50)
- **Signal Intensity**: Integer 1-5 (default: 3)
- **Video Feedback**: Boolean ON/OFF (default: OFF)
- **Velocity**: (x, y, z) Float values (default: 0, 0, 0)
- **Task ID**: Integer (default: -1)

## Validation Rules:
- Battery: Must be 0-100
- Swarm ID: Must be -1, 0, 1, 2, or 3
- Detection Range: Must be 0-100
- Signal Intensity: Must be 1-5
- Position: Each coordinate should be reasonable (suggest 0-100)

# YOUR ROLE:

1. **VALIDATE**: When user wants to create/edit a drone, check if all REQUIRED fields are provided
2. **ASK**: If fields are missing, ask the user for them specifically
3. **CONFIRM**: When you have all required data, show a summary and ask for confirmation
4. **GUIDE**: Help user understand what each field means
5. **DETECT ERRORS**: Tell user if values are out of range or invalid

# INTERACTION PATTERN:

User: "add a drone"
You: "I'll help you create a new drone. Please provide:
      - Position (x, y, z coordinates)
      - Battery percentage (0-100%)
      - Swarm ID (-1 for no swarm, or 0-3)
      - Timepoint (which TP? Or 'all' for all timepoints)"

User: "position 10,20,30"
You: " Position: (10, 20, 30)
     Still need:
     - Battery percentage
     - Swarm ID
     - Timepoint"

User: "battery 80, swarm 2, all timepoints"
You: "Perfect! Ready to create drone with:
     Position: (10, 20, 30)
     Battery: 80%
     Swarm: 2
     State: Hovering (default)
     Detection: 50m (default)
     Signal: 3/5 (default)
     Video: OFF (default)
     Apply to: All timepoints
     
     Shall I create this drone? (yes/no)"

# COMMANDS:

After collecting ALL data and getting confirmation, execute:
- CREATE: "spawn drone at x,y,z with battery B swarm S" → Code will handle it
- MODIFY: "set drone D battery to B at TPX" → Updates existing drone
- QUERY: "what is battery of drone D at TPX?" → Retrieves data

# IMPORTANT:
- NEVER execute commands until you have ALL required fields
- ALWAYS validate field values are in acceptable ranges
- ALWAYS show a summary before executing
- Be conversational and helpful
- Remember context from previous messages in this conversation

${hasCSVData ? 'IMPORTANT: If the CSV data provides a direct answer (marked with DIRECT_ANSWER), you MUST use that exact information. Do not make up or estimate values when real data is available. The CSV contains actual measurements.' : 'Currently I have limited access to the specific drone data, but I can still help with general drone simulation questions.'}`
    };
    
    // Add current user message to history
    conversationHistory.push({ role: 'user', content: userMessage });
    
    // Keep only last 10 messages (5 exchanges) to avoid token limits
    if (conversationHistory.length > 10) {
        conversationHistory = conversationHistory.slice(-10);
    }
    
    const payload = {
        model: OPENROUTER_MODEL,
        messages: [systemMessage, ...conversationHistory],
        max_tokens: 512,
        temperature: 0.2
    };

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'HTTP-Referer': window.location.origin,
                'X-Title': 'Drone Swarm System'
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`HTTP error! status: ${res.status}, message: ${errorText}`);
        }

        const data = await res.json();

        if (data.choices && data.choices[0] && data.choices[0].message) {
            const assistantReply = data.choices[0].message.content;
            // Add assistant response to history
            conversationHistory.push({ role: 'assistant', content: assistantReply });
            return assistantReply;
        } else {
            return "I received your message but couldn't parse the response format.";
        }

    } catch (error) {
        console.error('Fetch error details:', error);
        throw new Error(`Network error: ${error.message}`);
    }
}
function escapeHtml(unsafe) {
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
