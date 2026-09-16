using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UI;
using System.Linq;
using System;

public class DroneManager : MonoBehaviour
{
    [Header("Setup")]
    public GameObject[] dronePrefabs;
    public TextAsset droneDataCSV;
    public float secondsPerTimePoint = 1.5f;
    public float mapScale = 1f;
    public GameObject droneHUDPrefab;

    [Header("Web Communication")]
    public bool enableWebInteraction = true;
    public bool isPlaying = true;
    private bool simulationCompleted = false;

    [Header("Path Display")]
    public bool showPaths = true;
    public Material lineMaterial;
    
    [Header("Task Colors")]
    public Color taskDefaultColor = Color.gray;     // For TaskID -1
    public Color task1Color = Color.yellow;         // For TaskID 1
    public Color task2Color = Color.red;           // For TaskID 2

    [Header("Detection Range")]
    public bool showDetectionRange = false;
    public float detectionRangeRadius = 50f;
    public Material detectionRangeMaterial;

    [Header("UI Elements")]
    public TMPro.TextMeshProUGUI infoText;
    public Button togglePathsButton;
    public TMPro.TextMeshProUGUI pathsButtonText;

    [Header("Camera Control")]
    public FreeCamera freeCamera;

    [Header("Selection Visual")]
    public Material selectedMaterial;

[Header("Swarm Colors")]
public Color noSwarmColor = Color.red;        // SwarmID = -1
public Color swarm1Color = Color.magenta;     // SwarmID = 1  
public Color swarm2Color = Color.cyan;        // SwarmID = 2



[Header("Drone Isolation")]
public bool isolateDrones = false;
public int isolatedDroneID = 1;

    public Dictionary<int, List<DronePoint>> dronePaths = new();
    public Dictionary<int, GameObject> drones = new();
    private Dictionary<int, List<LineRenderer>> lineRenderers = new();
    private Dictionary<int, GameObject> pathParents = new();
    public Dictionary<int, int> currentIndex = new();
    private Dictionary<int, Material> originalMaterials = new();
    private Dictionary<int, GameObject> detectionSpheres = new();

    private float elapsed = 0;
    public float positionScale = 1f;
    private int selectedDroneID = -1;

    public struct DronePoint
{
    public Vector3 position;
    public Quaternion rotation;
    public Vector3 velocity;
    public float battery;
    public string state;
    public float detectionRange;
    public int signalIntensity;
    public bool videoFeedbackOn;
    public int swarmID;
    public int taskID;
}

    public Color GetSwarmColor(int swarmID)
    {
        switch (swarmID)
        {
            case -1: return noSwarmColor;
            case 1: return swarm1Color;
            case 2: return swarm2Color;
            default: return Color.white;
        }
    }



    void Start()
    {
        Debug.Log("=== STARTING DRONE MANAGER ===");
        LoadCSV();
        SpawnDrones();
        CreatePathLines();
        CreateDetectionSpheres();
        
        // Set initial UI message
        if (infoText != null)
        {
            infoText.text = "<color=cyan>Simulation Running</color>\n\nPress <color=yellow>SPACE</color> to pause\nPress <color=yellow>P</color> to toggle paths\nPress <color=yellow>R</color> to toggle detection range";
        }
        
        Debug.Log("=== CONTROLS ===");
        Debug.Log("SPACE - Pause/Resume (or Restart after completion)");
        Debug.Log("P - Toggle paths");
        Debug.Log("R - Toggle detection range");
        Debug.Log("1-4 - Isolate specific drone");
        Debug.Log("0 - Show all drones");
        
        // Force start the simulation
        isPlaying = true;
        simulationCompleted = false;
        Debug.Log("Simulation auto-started - isPlaying set to TRUE");
    }

    public void ShowDroneInfo(int id)
    {
        selectedDroneID = id;
        UpdateDroneInfo(id);
        HighlightDrone(id);
        SendDroneDataToWeb(id);
        
        if (freeCamera != null)
        {
            FocusCameraOnDrone(id);
        }
    }

    void UpdateDroneInfo(int id)
    {
        if (!dronePaths.ContainsKey(id)) return;
        
        int index = Mathf.Clamp(currentIndex[id], 0, dronePaths[id].Count - 1);
        var point = dronePaths[id][index];

        if (infoText != null)
        {
            string videoIcon = point.videoFeedbackOn ? "📹 ON" : "❌ OFF";
            
            infoText.text =
                $"Drone {id} - {point.state}\n" +
                $"Position: {point.position:F1}\n" +
                $"Battery: {point.battery}%\n" +
                $"Signal: {point.signalIntensity}/5\n" +
                $"Video: {videoIcon}\n" +
                $"Speed: {point.velocity.magnitude:F1} m/s";
        }
    }

    void HighlightDrone(int id)
    {
        foreach (var kv in drones)
        {
            if (originalMaterials.ContainsKey(kv.Key) && kv.Value != null)
            {
                var renderer = kv.Value.GetComponent<Renderer>();
                if (renderer != null)
                {
                    renderer.material = originalMaterials[kv.Key];
                }
            }
        }

        if (selectedMaterial != null && drones.ContainsKey(id) && drones[id] != null)
        {
            var renderer = drones[id].GetComponent<Renderer>();
            if (renderer != null)
            {
                renderer.material = selectedMaterial;
            }
        }
    }

    void SendDroneDataToWeb(int droneID)
    {
        if (!dronePaths.ContainsKey(droneID)) return;
        
        int index = Mathf.Clamp(currentIndex[droneID], 0, dronePaths[droneID].Count - 1);
        var point = dronePaths[droneID][index];

        string jsonData = $@"
        {{
            ""droneId"": {droneID},
            ""position"": {{
                ""x"": {point.position.x:F2},
                ""y"": {point.position.y:F2},
                ""z"": {point.position.z:F2}
            }},
            ""rotation"": {{
                ""pitch"": {point.rotation.eulerAngles.x:F1},
                ""yaw"": {point.rotation.eulerAngles.y:F1},
                ""roll"": {point.rotation.eulerAngles.z:F1}
            }},
            ""velocity"": {{
                ""x"": {point.velocity.x:F2},
                ""y"": {point.velocity.y:F2},
                ""z"": {point.velocity.z:F2}
            }},
            ""speed"": {point.velocity.magnitude:F2}
        }}";

        Debug.Log($"Web Data for Drone {droneID}: {jsonData}");
    }

    void FocusCameraOnDrone(int droneID)
    {
        if (freeCamera != null && drones.ContainsKey(droneID))
        {
            freeCamera.FocusOnPosition(drones[droneID].transform.position, 15f);
        }
    }

    void CheckSimulationCompletion()
{
    if (!isPlaying || simulationCompleted) return;
    
    bool allDronesFinished = true;
    
    foreach (var kv in drones)
    {
        int id = kv.Key;
        if (currentIndex.ContainsKey(id) && dronePaths.ContainsKey(id))
        {
            // Check if this drone has reached the end
            if (currentIndex[id] < dronePaths[id].Count - 1)
            {
                allDronesFinished = false;
                break;
            }
        }
    }
    
    if (allDronesFinished)
    {
        Debug.Log("=== SIMULATION COMPLETED ===");
        Debug.Log("All drones reached their final timepoints");
        Debug.Log("Press SPACE to restart the simulation");
        
        isPlaying = false;
        simulationCompleted = true;
        
        // Update UI to show completion
        if (infoText != null)
        {
            infoText.text = "<color=green>SIMULATION COMPLETED!</color>\n\nAll drones reached their destinations.\n\nPress <color=yellow>SPACE</color> to restart";
        }
    }
}

public void ResetSimulation()
{
    Debug.Log("=== RESETTING SIMULATION ===");
    
    // Reset all drones to starting positions
    foreach (var kv in drones)
    {
        int id = kv.Key;
        currentIndex[id] = 0;
        
        if (dronePaths.ContainsKey(id) && dronePaths[id].Count > 0)
        {
            var startPoint = dronePaths[id][0];
            kv.Value.transform.position = startPoint.position;
            kv.Value.transform.rotation = startPoint.rotation;
            
            // Update HUD for starting position
            UpdateDroneHUD(id, kv.Value, startPoint);
            
            // Update color for starting swarm
            UpdateDroneColor(kv.Value, startPoint.swarmID);
        }
    }
    
    elapsed = 0f;
    isPlaying = true;
    simulationCompleted = false;
    
    if (infoText != null)
    {
        infoText.text = "<color=cyan>Simulation Restarted</color>\n\nPress <color=yellow>SPACE</color> to pause";
    }
    
    Debug.Log("=== SIMULATION RESET COMPLETE ===");
    Debug.Log("Press SPACE to pause");
}

    void CreateDetectionSpheres()
    {
        Debug.Log("=== CREATING DETECTION SPHERES ===");
        
        foreach (var kv in drones)
        {
            int id = kv.Key;
            GameObject drone = kv.Value;

            if (drone == null) continue;

            GameObject sphere = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            sphere.name = "DetectionSphere_" + id;
            
            sphere.transform.position = drone.transform.position;
            
            float worldScale = detectionRangeRadius * 2f;
            sphere.transform.localScale = new Vector3(worldScale, worldScale, worldScale);
            
            Debug.Log($"Drone {id} sphere world scale: {sphere.transform.localScale}");

            var renderer = sphere.GetComponent<Renderer>();
            if (detectionRangeMaterial != null)
            {
                renderer.material = detectionRangeMaterial;
            }
            else
            {
                // Create a standard transparent material through the pool
                Material baseMat = new Material(Shader.Find("Standard"));
                baseMat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
                baseMat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
                baseMat.SetInt("_ZWrite", 0);
                baseMat.DisableKeyword("_ALPHATEST_ON");
                baseMat.EnableKeyword("_ALPHABLEND_ON");
                baseMat.DisableKeyword("_ALPHAPREMULTIPLY_ON");
                baseMat.renderQueue = 3000;
                
                renderer.material = DroneManagerMaterialPool.GetColoredMaterial(baseMat, new Color(0, 1, 0, 0.2f));
            }
            
            Destroy(sphere.GetComponent<Collider>());
            sphere.SetActive(showDetectionRange);
            detectionSpheres[id] = sphere;
        }

        Debug.Log($"Total spheres created: {detectionSpheres.Count}");
    }

    public void ToggleDetectionRange()
    {
        showDetectionRange = !showDetectionRange;
        
        foreach (var sphere in detectionSpheres.Values)
        {
            if (sphere != null)
                sphere.SetActive(showDetectionRange);
        }
        
        Debug.Log("Detection Range " + (showDetectionRange ? "shown" : "hidden"));
    }

    void UpdateDetectionSpheres()
    {
        foreach (var kv in drones)
        {
            int id = kv.Key;
            if (detectionSpheres.ContainsKey(id) && detectionSpheres[id] != null && drones[id] != null)
            {
                detectionSpheres[id].transform.position = drones[id].transform.position;
                float worldScale = detectionRangeRadius * 2f;
                detectionSpheres[id].transform.localScale = new Vector3(worldScale, worldScale, worldScale);
            }
        }
    }

    public void TogglePaths()
    {
        showPaths = !showPaths;
        UpdatePathVisibility();
        Debug.Log("Paths " + (showPaths ? "shown" : "hidden"));
    }

    void UpdatePathVisibility()
    {
        foreach (var kv in lineRenderers)
        {
            var list = kv.Value;
            if (list == null) continue;
            foreach (var lr in list)
            {
                if (lr != null)
                    lr.enabled = showPaths;
            }
        }
    }

    void LoadCSV()
{
        if (droneDataCSV == null)
        {
            Debug.LogError("DroneManager: droneDataCSV is not assigned in the Inspector. Please assign a CSV file.");
            return;
        }
    string[] lines = droneDataCSV.text.Split('\n');

    for (int i = 1; i < lines.Length; i++)
    {
        if (string.IsNullOrEmpty(lines[i].Trim())) continue;

        string[] values = lines[i].Split(',');
        if (values.Length < 17) continue;

        int id = int.Parse(values[0]);
        float x = float.Parse(values[5], CultureInfo.InvariantCulture) * positionScale;
        float y = float.Parse(values[6], CultureInfo.InvariantCulture) * positionScale;
        float z = float.Parse(values[7], CultureInfo.InvariantCulture) * positionScale;

        float pitch = float.Parse(values[11], CultureInfo.InvariantCulture);
        float roll = float.Parse(values[12], CultureInfo.InvariantCulture);
        float yaw = float.Parse(values[13], CultureInfo.InvariantCulture);

        float vx = float.Parse(values[8], CultureInfo.InvariantCulture);
        float vy = float.Parse(values[9], CultureInfo.InvariantCulture);
        float vz = float.Parse(values[10], CultureInfo.InvariantCulture);

        // PARSE THE NEW FIELDS:
        float battery = float.Parse(values[14], CultureInfo.InvariantCulture);
        string state = values[4];
        float detectionRange = float.Parse(values[15], CultureInfo.InvariantCulture);
        int signalIntensity = int.Parse(values[16]);
        string videoRaw = values[17].Trim();
        bool videoFeedbackOn = videoRaw.ToLower() == "yes";
        int swarmID = int.Parse(values[2]);
        int taskID = int.Parse(values[3]); // Column 4 is TaskID
        
        // Debug log for first few entries of each drone to verify parsing
        if (!dronePaths.ContainsKey(id) || dronePaths[id].Count < 3)
        {
            Debug.Log($"CSV Parse - Drone {id}: Video='{videoRaw}' → {videoFeedbackOn}, State={state}, Battery={battery}%");
        }

        if (!dronePaths.ContainsKey(id))
            dronePaths[id] = new List<DronePoint>();

        dronePaths[id].Add(new DronePoint
        {
            position = new Vector3(x, y, z),
            rotation = Quaternion.Euler(pitch, yaw, roll),
            velocity = new Vector3(vx, vy, vz),
            battery = battery,
            state = state,
            detectionRange = detectionRange,
            signalIntensity = signalIntensity,
            videoFeedbackOn = videoFeedbackOn,
            swarmID = swarmID,
            taskID = taskID
        });
    }
}

    void SpawnDrones()
    {
        foreach (var kv in dronePaths)
        {
            int id = kv.Key;
            var firstPoint = kv.Value[0];

            if (id - 1 < 0 || id - 1 >= dronePrefabs.Length || dronePrefabs[id - 1] == null)
            {
                Debug.LogError($"Cannot spawn Drone {id}: Prefab issue");
                continue;
            }

            GameObject d = Instantiate(dronePrefabs[id - 1]);
            d.name = $"Drone_{id}";
            d.transform.position = firstPoint.position;
            d.transform.rotation = firstPoint.rotation;

            if (droneHUDPrefab != null)
        {
            GameObject droneHUD = Instantiate(droneHUDPrefab);
            droneHUD.name = $"DroneHUD_{id}";
            droneHUD.transform.SetParent(d.transform);
            droneHUD.transform.localPosition = new Vector3(0, 2f, 0); // 2 units above drone
            droneHUD.transform.localRotation = Quaternion.identity;
            
            // Get the HUD controller and set initial values
            var hudController = droneHUD.GetComponentInChildren<DroneHUDManager>();
            if (hudController != null)
            {
                hudController.UpdateDroneID($"DRONE_{id}");
                hudController.UpdateBattery(firstPoint.battery);
                hudController.UpdateState(firstPoint.state);
                hudController.UpdateSignalStrength(firstPoint.signalIntensity);
                hudController.UpdateVideoStatus(firstPoint.videoFeedbackOn);
            }
        }

            // Use GetComponentInChildren to handle prefab meshes on child objects
            var renderer = d.GetComponentInChildren<Renderer>();
            if (renderer != null)
            {
                // Store a copy of the original material so we can create colored instances later
                originalMaterials[id] = new Material(renderer.material);
            }

            if (d.GetComponent<Collider>() == null)
            {
                d.AddComponent<BoxCollider>();
            }

            var clickable = d.AddComponent<DroneClickable>();
            clickable.droneID = id;
            clickable.onClicked = ShowDroneInfo;

            drones[id] = d;
            currentIndex[id] = 0;

            // Set initial color according to the swarm ID in the first data point
            UpdateDroneColor(d, firstPoint.swarmID);
        }
    }

    void CreatePathLines()
    {
            // Remove existing path parents first
            foreach (var kvp in pathParents)
            {
                if (kvp.Value != null)
                    Destroy(kvp.Value);
            }
            pathParents.Clear();

            foreach (var kv in dronePaths)
        {
            int droneID = kv.Key;
            var path = kv.Value;
            
            // Create a parent object for all line segments
            GameObject pathParent = new GameObject($"DronePath_{droneID}");
            List<LineRenderer> segments = new List<LineRenderer>();

            // Create line segments
            for (int i = 0; i < path.Count - 1; i++)
            {
                var currentPoint = path[i];
                var nextPoint = path[i + 1];
                
                // Create a new line segment only if it's visible
                GameObject segmentObj = new GameObject($"PathSegment_{i}");
                segmentObj.transform.parent = pathParent.transform;
                
                LineRenderer lr = segmentObj.AddComponent<LineRenderer>();
                if (lineMaterial != null)
                    lr.material = lineMaterial; // Use shared material directly
                else {
                    // Use the material pool for default material
                    Material defaultMat = DroneManagerMaterialPool.GetColoredMaterial(new Material(Shader.Find("Sprites/Default")), Color.white);
                    lr.material = defaultMat;
                }
                lr.widthMultiplier = 0.2f;
                lr.positionCount = 2;  // Each segment is just 2 points
                
                // Set the two points for this segment
                lr.SetPosition(0, currentPoint.position);
                lr.SetPosition(1, nextPoint.position);
                
                // Set color based on the TaskID
                Color segmentColor = GetTaskColor(currentPoint.taskID);
                lr.startColor = segmentColor;
                lr.endColor = segmentColor;
                
                Debug.Log($"Drone {droneID} segment {i}: TaskID={currentPoint.taskID}, Color={segmentColor}");
                
                lr.enabled = showPaths;
                segments.Add(lr);
            }

            // Add a short indicator after the last waypoint to show the final task (small segment)
            if (path.Count > 0)
            {
                var lastPoint = path[path.Count - 1];
                Vector3 dir = Vector3.up; // fallback
                if (path.Count > 1)
                {
                    var prev = path[path.Count - 2];
                    dir = (lastPoint.position - prev.position).normalized;
                    if (dir == Vector3.zero) dir = Vector3.up;
                }

                float indicatorLength = 1.0f * positionScale; // small visible marker
                Vector3 endPos = lastPoint.position + dir * indicatorLength;

                GameObject endObj = new GameObject("EndIndicator");
                endObj.transform.parent = pathParent.transform;
                LineRenderer endLr = endObj.AddComponent<LineRenderer>();
                if (lineMaterial != null)
                    endLr.material = new Material(lineMaterial);
                else
                    endLr.material = new Material(Shader.Find("Sprites/Default"));
                endLr.widthMultiplier = 0.2f;
                endLr.positionCount = 2;
                endLr.SetPosition(0, lastPoint.position);
                endLr.SetPosition(1, endPos);
                Color endColor = GetTaskColor(lastPoint.taskID);
                endLr.startColor = endColor;
                endLr.endColor = endColor;
                endLr.enabled = showPaths;
                segments.Add(endLr);
                Debug.Log($"Added end indicator for Drone {droneID}: TaskID={lastPoint.taskID}, Color={endColor}");
            }
            // Store all segments for this drone's path
            lineRenderers[droneID] = segments;
            pathParents[droneID] = pathParent;
            Debug.Log($"Created path for Drone {droneID} with {segments.Count} colored segments");
        }
    }

    Color GetTaskColor(int taskID)
    {
        switch (taskID)
        {
            case -1: return taskDefaultColor;
            case 1: return task1Color;
            case 2: return task2Color;
            default: return taskDefaultColor;
        }
    }

    private Gradient CreateGradient(Color[] colors)
    {
        Gradient gradient = new Gradient();
        GradientColorKey[] colorKeys = new GradientColorKey[colors.Length];
        GradientAlphaKey[] alphaKeys = new GradientAlphaKey[colors.Length];

        for (int i = 0; i < colors.Length; i++)
        {
            float time = i / (float)(colors.Length - 1);
            colorKeys[i] = new GradientColorKey(colors[i], time);
            alphaKeys[i] = new GradientAlphaKey(1.0f, time);
        }

        gradient.SetKeys(colorKeys, alphaKeys);
        return gradient;
    }

    void Update()
    {
        // SPACEBAR: Pause/Resume or Restart after completion
        // Check for both KeyCode.Space and the string " " for WebGL compatibility
        bool spacePressed = Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown("space");
        
        if (spacePressed)
        {
            Debug.Log("Space key detected!");
            if (simulationCompleted)
            {
                // If simulation is completed, restart it
                ResetSimulation();
            }
            else
            {
                // Toggle pause/resume
                TogglePlayPause();
            }
        }
        
        if (isPlaying)
        {
            elapsed += Time.deltaTime;
            MoveDrones();
        }

        UpdateDetectionSpheres();

        foreach (var kv in lineRenderers)
        {
            var list = kv.Value;
            if (list == null) continue;
            foreach (var lr in list)
            {
                if (lr != null)
                    lr.enabled = showPaths;
            }
        }
        
        if (Input.GetKeyDown(KeyCode.P))
        {
            TogglePaths();
        }
        
        if (Input.GetKeyDown(KeyCode.R))
        {
            ToggleDetectionRange();
        }

        if (Input.GetKeyDown(KeyCode.Alpha1)) ToggleDroneIsolation(1);
        if (Input.GetKeyDown(KeyCode.Alpha2)) ToggleDroneIsolation(2);
        if (Input.GetKeyDown(KeyCode.Alpha3)) ToggleDroneIsolation(3);
        if (Input.GetKeyDown(KeyCode.Alpha4)) ToggleDroneIsolation(4);
        if (Input.GetKeyDown(KeyCode.Alpha5) || Input.GetKeyDown(KeyCode.Alpha0)) ToggleDroneIsolation(0);
    }
    
    public void TogglePlayPause()
    {
        if (simulationCompleted)
        {
            // If completed, restart instead of resuming
            ResetSimulation();
            return;
        }
        
        isPlaying = !isPlaying;
        
        if (isPlaying)
        {
            Debug.Log("=== SIMULATION RESUMED ===");
            if (infoText != null)
            {
                infoText.text = "<color=cyan>Simulation Running</color>\n\nPress <color=yellow>SPACE</color> to pause";
            }
        }
        else
        {
            Debug.Log("=== SIMULATION PAUSED ===");
            if (infoText != null)
            {
                infoText.text = "<color=orange>Simulation Paused</color>\n\nPress <color=yellow>SPACE</color> to resume";
            }
        }
    }

    public void ToggleDroneIsolation(int droneID)
{
    if (droneID == 0)
    {
        isolateDrones = false;
        Debug.Log("Showing all drones");
    }
    else
    {
        isolateDrones = true;
        isolatedDroneID = droneID;
        Debug.Log($"Isolating Drone {droneID}");
    }
    
    UpdateDroneVisibility();
}

    void UpdateDroneVisibility()
    {
        foreach (var kv in drones)
        {
            int id = kv.Key;
            GameObject drone = kv.Value;
            
            bool shouldBeVisible = !isolateDrones || id == isolatedDroneID;
            
            // IMPORTANT: Get HUD reference BEFORE changing drone active state
            Canvas hud = null;
            Transform[] allChildren = drone.GetComponentsInChildren<Transform>(true);
            foreach (Transform child in allChildren)
            {
                Canvas canvas = child.GetComponent<Canvas>();
                if (canvas != null)
                {
                    hud = canvas;
                    break;
                }
            }
            
            // Set drone visibility
            drone.SetActive(shouldBeVisible);
            
            // Set HUD visibility - ensure it's active when drone is visible
            if (hud != null)
            {
                hud.gameObject.SetActive(shouldBeVisible);
                // Force enable the canvas when showing
                if (shouldBeVisible)
                {
                    hud.enabled = true;
                }
            }
            
            // Set path visibility (iterate all segments)
            if (lineRenderers.ContainsKey(id))
            {
                var list = lineRenderers[id];
                if (list != null)
                {
                    foreach (var lr in list)
                    {
                        if (lr != null)
                            lr.enabled = shouldBeVisible && showPaths;
                    }
                }
            }
            
            // FIX DETECTION SPHERE VISIBILITY
            if (detectionSpheres.ContainsKey(id) && detectionSpheres[id] != null)
            {
                detectionSpheres[id].SetActive(shouldBeVisible && showDetectionRange);
            }
        }
        
        Debug.Log($"Updated visibility - Isolate: {isolateDrones}, DroneID: {isolatedDroneID}");
    }

    void MoveDrones()
    {
        // Debug check - only log once every 60 frames to avoid spam
        if (Time.frameCount % 60 == 0)
        {
            Debug.Log($"MoveDrones called - Drones count: {drones.Count}, isPlaying: {isPlaying}");
        }
        
        foreach (var kv in drones)
        {
            int id = kv.Key;
            GameObject drone = kv.Value;

            if (isolateDrones && id != isolatedDroneID)
                continue;
                
            
            var path = dronePaths[id];

            if (!currentIndex.ContainsKey(id))
                currentIndex[id] = 0;

            int index = currentIndex[id];  // This is your current waypoint index

            if (index >= path.Count - 1)
            {
                var finalPoint = path[path.Count - 1];
                drone.transform.position = finalPoint.position;
                drone.transform.rotation = finalPoint.rotation;
                
                // UPDATE DRONE COLOR FOR FINAL POSITION
                UpdateDroneColor(drone, path[currentIndex[id]].swarmID);
                continue;
            }

            var current = path[index];
            var next = path[index + 1];

            float speed = current.velocity.magnitude;

            drone.transform.position = Vector3.MoveTowards(
                drone.transform.position,
                next.position,
                speed * Time.deltaTime * positionScale
            );

            drone.transform.rotation = Quaternion.Lerp(
                current.rotation,
                next.rotation,
                Vector3.Distance(drone.transform.position, current.position) /
                Vector3.Distance(next.position, current.position)
            );

            // UPDATE DRONE COLOR WITH CURRENT DATA
            UpdateDroneColor(drone, path[currentIndex[id]].swarmID);

            if (Vector3.Distance(drone.transform.position, next.position) < 0.1f)
            {
                currentIndex[id]++;
                drone.transform.position = next.position;
                drone.transform.rotation = next.rotation;
                
                // Update HUD when reaching waypoint
                UpdateDroneHUD(id, drone, next);
                
                Debug.Log($"Drone {id} reached waypoint {currentIndex[id]}. New state: {next.state}, Battery: {next.battery}%");
                
                if (selectedDroneID == id)
                {
                    UpdateDroneInfo(id);
                }
            }
        }

        CheckSimulationCompletion();
    }

    // Update drone color based on swarm ID. Uses child renderers and preserves original material.
    void UpdateDroneColor(GameObject drone, int swarmID)
    {
        if (drone == null) return;

        var renderers = drone.GetComponentsInChildren<Renderer>();
        if (renderers == null || renderers.Length == 0)
        {
            Debug.LogWarning($"UpdateDroneColor: No Renderer components found on {drone.name}");
            return;
        }

        var clickable = drone.GetComponent<DroneClickable>();
        int droneID = clickable != null ? clickable.droneID : -1;

        // Don't override selected drone's highlight
        if (selectedDroneID == droneID) return;

        Color swarmColor = GetSwarmColor(swarmID);

        // Apply color to all child renderers and their materials
        foreach (var rend in renderers)
        {
            if (rend == null) continue;

            Material[] mats = new Material[rend.materials.Length];
            for (int i = 0; i < rend.materials.Length; i++)
            {
                Material baseMat = rend.materials[i];
                // If we have stored an original material for this drone, use that as the base
                if (droneID != -1 && originalMaterials.ContainsKey(droneID))
                    baseMat = originalMaterials[droneID];

                // Use the material pool to get a colored material
                mats[i] = DroneManagerMaterialPool.GetColoredMaterial(baseMat, swarmColor);
            }
            rend.materials = mats;
        }

        Debug.Log($"Drone {droneID} color set to swarm {swarmID} color: {swarmColor}");
    }
    
    // Update drone HUD with current data
    void UpdateDroneHUD(int droneID, GameObject drone, DronePoint point)
    {
        var hudController = drone.GetComponentInChildren<DroneHUDManager>();
        if (hudController != null)
        {
            // Update all HUD elements with current drone data
            hudController.UpdateDroneID(droneID.ToString());
            hudController.UpdateBattery(point.battery);
            hudController.UpdateState(point.state);
            hudController.UpdateSignalStrength(point.signalIntensity);
            hudController.UpdateVideoStatus(point.videoFeedbackOn);
            
            // Update detection range if available
            if (point.detectionRange > 0)
            {
                hudController.UpdateDetectionRange(point.detectionRange);
            }
            
            // Update position in the HUD (optional, since it's visible in the 3D view)
            // hudController.UpdatePosition(point.position);
        }
    }
    
    // ==================== AI COMMAND IMPLEMENTATIONS ====================
    
    /// <summary>
    /// Spawn a new drone at runtime at the specified position
    /// </summary>
    public int SpawnNewDrone(Vector3 position)
    {
        try
        {
            // Find the next available drone ID
            int newDroneId = 1;
            while (drones.ContainsKey(newDroneId))
            {
                newDroneId++;
            }
            
            // Choose a drone prefab (use first one or random)
            if (dronePrefabs == null || dronePrefabs.Length == 0)
            {
                Debug.LogError("No drone prefabs available!");
                return -1;
            }
            
            GameObject dronePrefab = dronePrefabs[0]; // Use first prefab
            GameObject newDrone = Instantiate(dronePrefab, position, Quaternion.identity);
            newDrone.name = $"Drone_{newDroneId}";
            
            // Add to drones dictionary
            drones[newDroneId] = newDrone;
            
            // Set up DroneClickable component
            var clickable = newDrone.GetComponent<DroneClickable>();
            if (clickable == null)
            {
                clickable = newDrone.AddComponent<DroneClickable>();
            }
            clickable.droneID = newDroneId;
            clickable.onClicked = ShowDroneInfo;
            
            // Create a simple path with just the spawn position
            List<DronePoint> newPath = new List<DronePoint>();
            DronePoint initialPoint = new DronePoint
            {
                position = position,
                rotation = Quaternion.identity,
                velocity = Vector3.zero,
                battery = 100f,
                state = "Hovering",
                detectionRange = detectionRangeRadius,
                signalIntensity = 100,
                videoFeedbackOn = true,
                swarmID = -1,
                taskID = -1
            };
            newPath.Add(initialPoint);
            
            dronePaths[newDroneId] = newPath;
            currentIndex[newDroneId] = 0;
            
            // Store original material
            var renderer = newDrone.GetComponentInChildren<Renderer>();
            if (renderer != null && renderer.material != null)
            {
                originalMaterials[newDroneId] = renderer.material;
            }
            
            // Create HUD if prefab exists
            if (droneHUDPrefab != null)
            {
                GameObject hudObj = Instantiate(droneHUDPrefab, newDrone.transform);
                var hudManager = hudObj.GetComponent<DroneHUDManager>();
                if (hudManager != null)
                {
                    hudManager.UpdateBattery(100f);
                    hudManager.UpdateState("Hovering");
                    hudManager.UpdateSignalStrength(100);
                    hudManager.UpdateVideoStatus(true);
                }
            }
            
            Debug.Log($"Successfully spawned drone {newDroneId} at {position}");
            return newDroneId;
        }
        catch (System.Exception e)
        {
            Debug.LogError($"SpawnNewDrone error: {e.Message}");
            return -1;
        }
    }
    
    /// <summary>
    /// Set drone battery at CURRENT timepoint (for real-time updates)
    /// </summary>
    public bool SetDroneBatteryNow(int droneId, float battery)
    {
        try
        {
            if (!drones.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} not found!");
                return false;
            }
            
            if (!currentIndex.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} has no current index!");
                return false;
            }
            
            int currentTP = currentIndex[droneId];
            return SetDroneBatteryAtTimepoint(droneId, battery, currentTP);
        }
        catch (System.Exception e)
        {
            Debug.LogError($"SetDroneBatteryNow error: {e.Message}");
            return false;
        }
    }
    
    /// <summary>
    /// Set drone battery at a specific timepoint
    /// </summary>
    public bool SetDroneBatteryAtTimepoint(int droneId, float battery, int timepoint)
    {
        try
        {
            if (!dronePaths.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} not found!");
                return false;
            }
            
            var path = dronePaths[droneId];
            if (timepoint < 0 || timepoint >= path.Count)
            {
                Debug.LogError($"Timepoint {timepoint} out of range for drone {droneId}. Valid range: 0-{path.Count - 1}");
                return false;
            }
            
            // Modify the battery at the specified timepoint
            DronePoint point = path[timepoint];
            point.battery = Mathf.Clamp(battery, 0f, 100f);
            path[timepoint] = point;
            
            // If this is the current timepoint, update the HUD immediately
            if (currentIndex.ContainsKey(droneId) && currentIndex[droneId] == timepoint)
            {
                if (drones.ContainsKey(droneId))
                {
                    UpdateDroneHUD(droneId, drones[droneId], point);
                }
            }
            
            Debug.Log($"Set drone {droneId} battery to {battery}% at timepoint {timepoint}");
            return true;
        }
        catch (System.Exception e)
        {
            Debug.LogError($"SetDroneBatteryAtTimepoint error: {e.Message}");
            return false;
        }
    }
    
    /// <summary>
    /// Get drone battery at a specific timepoint
    /// </summary>
    public float GetDroneBatteryAtTimepoint(int droneId, int timepoint)
    {
        try
        {
            if (!dronePaths.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} not found!");
                return -1f;
            }
            
            var path = dronePaths[droneId];
            if (timepoint < 0 || timepoint >= path.Count)
            {
                Debug.LogError($"Timepoint {timepoint} out of range for drone {droneId}. Valid range: 0-{path.Count - 1}");
                return -1f;
            }
            
            float battery = path[timepoint].battery;
            Debug.Log($"Drone {droneId} battery at timepoint {timepoint}: {battery}%");
            return battery;
        }
        catch (System.Exception e)
        {
            Debug.LogError($"GetDroneBatteryAtTimepoint error: {e.Message}");
            return -1f;
        }
    }
    
    /// <summary>
    /// Assign a drone to a swarm (changes its color)
    /// </summary>
    public bool AssignDroneToSwarm(int droneId, int swarmId)
    {
        try
        {
            if (!drones.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} not found!");
                return false;
            }
            
            if (!dronePaths.ContainsKey(droneId))
            {
                Debug.LogError($"Drone {droneId} path not found!");
                return false;
            }
            
            // Update swarmID for all timepoints in the path
            var path = dronePaths[droneId];
            for (int i = 0; i < path.Count; i++)
            {
                DronePoint point = path[i];
                point.swarmID = swarmId;
                path[i] = point;
            }
            
            // Update the drone's visual color immediately
            UpdateDroneColor(drones[droneId], swarmId);
            
            Debug.Log($"Assigned drone {droneId} to swarm {swarmId}");
            return true;
        }
        catch (System.Exception e)
        {
            Debug.LogError($"AssignDroneToSwarm error: {e.Message}");
            return false;
        }
    }
}


