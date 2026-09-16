using UnityEngine;
using System.Collections.Generic;
using Newtonsoft.Json;

/// <summary>
/// Unity C# Script for AI Drone Controller Integration
/// Place this script on a GameObject named "DroneManagerWeb" in your Unity scene
/// </summary>
public class DroneManagerWeb : MonoBehaviour
{
    [System.Serializable]
    public class AICommand
    {
        public string action;
        public int droneId;
        public Vector3Data position;
        public Vector3Data velocity;
        public float battery;
        public string state;
        public int swarmId;
        public int taskId;
        public float detectionRange;
        public int signalIntensity;
        public string parameter;
        public object value;
    }

    [System.Serializable]
    public class Vector3Data
    {
        public float x;
        public float y;
        public float z;

        public Vector3 ToVector3()
        {
            return new Vector3(x, y, z);
        }
    }

    // Dictionary to track all active drones
    private Dictionary<int, GameObject> activeDrones = new Dictionary<int, GameObject>();

    // Prefab for drones (assign in Unity Inspector)
    public GameObject dronePrefab;

    // Parent transform for organization
    public Transform dronesParent;

    void Start()
    {
        Debug.Log("DroneManagerWeb initialized and ready for AI commands");
    }

    /// <summary>
    /// Main entry point for AI commands from JavaScript
    /// </summary>
    /// <param name="jsonCommand">JSON string containing command data</param>
    public void HandleAICommand(string jsonCommand)
    {
        try
        {
            Debug.Log($"Received AI Command: {jsonCommand}");

            AICommand cmd = JsonConvert.DeserializeObject<AICommand>(jsonCommand);

            switch (cmd.action)
            {
                case "spawn_drone":
                    SpawnDrone(cmd);
                    break;

                case "despawn_drone":
                    DespawnDrone(cmd.droneId);
                    break;

                case "update_position":
                    UpdateDronePosition(cmd.droneId, cmd.position.ToVector3());
                    break;

                case "update_velocity":
                    UpdateDroneVelocity(cmd.droneId, cmd.velocity.ToVector3());
                    break;

                case "update_parameter":
                    UpdateDroneParameter(cmd.droneId, cmd.parameter, cmd.value);
                    break;

                case "update_swarm":
                    UpdateDroneSwarm(cmd.droneId, cmd.swarmId);
                    break;

                case "update_task":
                    UpdateDroneTask(cmd.droneId, cmd.taskId);
                    break;

                case "update_state":
                    UpdateDroneState(cmd.droneId, cmd.state);
                    break;

                default:
                    Debug.LogWarning($"Unknown AI command action: {cmd.action}");
                    break;
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"Error processing AI command: {e.Message}");
        }
    }

    /// <summary>
    /// Spawn a new drone in the scene
    /// </summary>
    private void SpawnDrone(AICommand cmd)
    {
        if (activeDrones.ContainsKey(cmd.droneId))
        {
            Debug.LogWarning($"Drone {cmd.droneId} already exists!");
            return;
        }

        if (dronePrefab == null)
        {
            Debug.LogError("Drone prefab not assigned!");
            return;
        }

        // Instantiate drone
        GameObject drone = Instantiate(dronePrefab, cmd.position.ToVector3(), Quaternion.identity);
        drone.name = $"Drone_{cmd.droneId}";

        // Set parent if specified
        if (dronesParent != null)
        {
            drone.transform.SetParent(dronesParent);
        }

        // Get or add DroneController component
        DroneController controller = drone.GetComponent<DroneController>();
        if (controller == null)
        {
            controller = drone.AddComponent<DroneController>();
        }

        // Initialize drone properties
        controller.droneId = cmd.droneId;
        controller.battery = cmd.battery;
        controller.state = cmd.state;
        controller.swarmId = cmd.swarmId;
        controller.taskId = cmd.taskId;
        controller.detectionRange = cmd.detectionRange;
        controller.signalIntensity = cmd.signalIntensity;

        // Add to active drones dictionary
        activeDrones[cmd.droneId] = drone;

        Debug.Log($"Spawned drone {cmd.droneId} at position {cmd.position.ToVector3()}");
    }

    /// <summary>
    /// Remove a drone from the scene
    /// </summary>
    private void DespawnDrone(int droneId)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        GameObject drone = activeDrones[droneId];
        activeDrones.Remove(droneId);
        Destroy(drone);

        Debug.Log($"Despawned drone {droneId}");
    }

    /// <summary>
    /// Update drone position
    /// </summary>
    private void UpdateDronePosition(int droneId, Vector3 position)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        activeDrones[droneId].transform.position = position;
        Debug.Log($"Updated drone {droneId} position to {position}");
    }

    /// <summary>
    /// Update drone velocity
    /// </summary>
    private void UpdateDroneVelocity(int droneId, Vector3 velocity)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        DroneController controller = activeDrones[droneId].GetComponent<DroneController>();
        if (controller != null)
        {
            controller.velocity = velocity;
        }

        // If using Rigidbody
        Rigidbody rb = activeDrones[droneId].GetComponent<Rigidbody>();
        if (rb != null)
        {
            rb.velocity = velocity;
        }

        Debug.Log($"Updated drone {droneId} velocity to {velocity}");
    }

    /// <summary>
    /// Update generic drone parameter
    /// </summary>
    private void UpdateDroneParameter(int droneId, string parameter, object value)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        DroneController controller = activeDrones[droneId].GetComponent<DroneController>();
        if (controller == null) return;

        switch (parameter)
        {
            case "battery":
                controller.battery = System.Convert.ToSingle(value);
                break;

            case "detectionRange":
                controller.detectionRange = System.Convert.ToSingle(value);
                break;

            case "signalIntensity":
                controller.signalIntensity = System.Convert.ToInt32(value);
                break;

            default:
                Debug.LogWarning($"Unknown parameter: {parameter}");
                break;
        }

        Debug.Log($"Updated drone {droneId} parameter {parameter} to {value}");
    }

    /// <summary>
    /// Update drone swarm assignment
    /// </summary>
    private void UpdateDroneSwarm(int droneId, int swarmId)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        DroneController controller = activeDrones[droneId].GetComponent<DroneController>();
        if (controller != null)
        {
            controller.swarmId = swarmId;
        }

        Debug.Log($"Assigned drone {droneId} to swarm {swarmId}");
    }

    /// <summary>
    /// Update drone task assignment
    /// </summary>
    private void UpdateDroneTask(int droneId, int taskId)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        DroneController controller = activeDrones[droneId].GetComponent<DroneController>();
        if (controller != null)
        {
            controller.taskId = taskId;
        }

        Debug.Log($"Assigned task {taskId} to drone {droneId}");
    }

    /// <summary>
    /// Update drone state
    /// </summary>
    private void UpdateDroneState(int droneId, string state)
    {
        if (!activeDrones.ContainsKey(droneId))
        {
            Debug.LogWarning($"Drone {droneId} not found!");
            return;
        }

        DroneController controller = activeDrones[droneId].GetComponent<DroneController>();
        if (controller != null)
        {
            controller.state = state;
        }

        Debug.Log($"Changed drone {droneId} state to {state}");
    }

    /// <summary>
    /// Get all active drone IDs (for debugging)
    /// </summary>
    public List<int> GetActiveDroneIds()
    {
        return new List<int>(activeDrones.Keys);
    }

    /// <summary>
    /// Get drone count (for debugging)
    /// </summary>
    public int GetDroneCount()
    {
        return activeDrones.Count;
    }
}

/// <summary>
/// Individual drone controller component
/// Attach to each drone prefab
/// </summary>
public class DroneController : MonoBehaviour
{
    [Header("Drone Identity")]
    public int droneId;

    [Header("Physical Properties")]
    public Vector3 velocity;
    public Vector3 rotation;

    [Header("Operational Parameters")]
    [Range(0, 100)]
    public float battery = 100f;

    [Header("Mission Assignment")]
    public int swarmId = -1;
    public int taskId = -1;
    public string state = "Hovering";

    [Header("Sensor Configuration")]
    [Range(0, 1000)]
    public float detectionRange = 50f;

    [Range(1, 5)]
    public int signalIntensity = 5;

    public bool videoFeedback = true;

    [Header("Visual Indicators")]
    public Material normalMaterial;
    public Material lowBatteryMaterial;
    public GameObject detectionRangeVisual;

    private Renderer droneRenderer;

    void Start()
    {
        droneRenderer = GetComponent<Renderer>();
        UpdateVisuals();
    }

    void Update()
    {
        // Apply velocity if not using physics
        if (GetComponent<Rigidbody>() == null)
        {
            transform.position += velocity * Time.deltaTime;
        }

        // Update visuals based on state
        UpdateVisuals();

        // Simulate battery drain (optional)
        if (state != "Hovering" && battery > 0)
        {
            battery -= Time.deltaTime * 0.1f; // Drain rate
            battery = Mathf.Max(0, battery);
        }
    }

    void UpdateVisuals()
    {
        // Change color based on battery
        if (droneRenderer != null)
        {
            if (battery < 20 && lowBatteryMaterial != null)
            {
                droneRenderer.material = lowBatteryMaterial;
            }
            else if (normalMaterial != null)
            {
                droneRenderer.material = normalMaterial;
            }
        }

        // Update detection range visual
        if (detectionRangeVisual != null)
        {
            detectionRangeVisual.transform.localScale = Vector3.one * detectionRange * 2;
        }
    }

    /// <summary>
    /// Send drone data back to web interface
    /// </summary>
    public void SendDataToWeb()
    {
        var data = new
        {
            droneId = this.droneId,
            position = new { x = transform.position.x, y = transform.position.y, z = transform.position.z },
            rotation = new { x = transform.eulerAngles.x, y = transform.eulerAngles.y, z = transform.eulerAngles.z },
            velocity = new { x = velocity.x, y = velocity.y, z = velocity.z },
            battery = this.battery,
            state = this.state,
            swarmId = this.swarmId,
            taskId = this.taskId,
            detectionRange = this.detectionRange,
            signalIntensity = this.signalIntensity
        };

        string jsonData = JsonConvert.SerializeObject(data);

#if UNITY_WEBGL && !UNITY_EDITOR
        Application.ExternalCall("droneDataHandler", jsonData);
#else
        Debug.Log($"Drone {droneId} data: {jsonData}");
#endif
    }

    void OnDrawGizmos()
    {
        // Draw detection range in editor
        Gizmos.color = new Color(0, 1, 0, 0.2f);
        Gizmos.DrawWireSphere(transform.position, detectionRange);

        // Draw swarm indicator
        if (swarmId > 0)
        {
            Gizmos.color = Color.cyan;
            Gizmos.DrawWireCube(transform.position + Vector3.up * 2, Vector3.one * 0.5f);
        }
    }
}
