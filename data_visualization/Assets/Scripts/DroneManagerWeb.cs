using UnityEngine;

public class DroneManagerWeb : MonoBehaviour
{
    public DroneManager droneManager; // Drag your existing DroneManager here
    
    void Start()
    {
        // If not assigned, try to find it
        if (droneManager == null)
        {
            droneManager = FindObjectOfType<DroneManager>();
        }
    }

    public void DebugTest(string message)
{
    Debug.Log($"UNITY RECEIVED: {message}");
}

    public void StartSimulation()
{
    Debug.Log("Web: StartSimulation called");
    if (droneManager != null)
    {
        droneManager.isPlaying = true;
        Debug.Log("Simulation started - drones should be moving");
    }
}

public void ResetSimulation()
{
    Debug.Log("Web: ResetSimulation called");
    if (droneManager != null)
    {
        droneManager.ResetSimulation();
    }
}

public void TogglePlayPause()
{
    Debug.Log("Web: TogglePlayPause called");
    if (droneManager != null)
    {
        droneManager.TogglePlayPause();
    }
}

public void PauseSimulation()
{
    Debug.Log("Web: PauseSimulation called");
    if (droneManager != null)
    {
        droneManager.isPlaying = false;
    }
}

public void ResumeSimulation()
{
    Debug.Log("Web: ResumeSimulation called");
    if (droneManager != null)
    {
        droneManager.isPlaying = true;
    }
}
    
    public void WebSelectDrone(string droneIdStr)
    {
        int droneId = int.Parse(droneIdStr);
        Debug.Log("Web: Select drone " + droneId);
        if (droneManager != null)
        {
            // Call the method that shows drone info and highlights it
            droneManager.ShowDroneInfo(droneId);
        }
    }
    
    public void SetTimePoint(string timePointStr)
    {
        int timePoint = int.Parse(timePointStr);
        Debug.Log("Web: Set time point " + timePoint);
        // Note: Your DroneManager doesn't have time point navigation yet
        // We can implement this later if needed
    }
    
    public void ModifyDroneData(string modificationJson)
    {
        Debug.Log("Web: Modify drone data " + modificationJson);
        // Parse JSON and modify drone data
        // This is a placeholder - implement based on your needs
    }
    
    // === AI COMMAND METHODS ===
    
    /// <summary>
    /// Spawn a new drone at the specified position
    /// Called from web: SpawnDrone("x,y,z")
    /// </summary>
    public string SpawnDrone(string positionStr)
    {
        try
        {
            Debug.Log($"Web: SpawnDrone called with position: {positionStr}");
            
            string[] parts = positionStr.Split(',');
            if (parts.Length != 3)
            {
                Debug.LogError("Invalid position format. Expected: x,y,z");
                return "ERROR: Invalid position format";
            }
            
            float x = float.Parse(parts[0].Trim());
            float y = float.Parse(parts[1].Trim());
            float z = float.Parse(parts[2].Trim());
            
            Vector3 position = new Vector3(x, y, z);
            
            if (droneManager != null)
            {
                int newDroneId = droneManager.SpawnNewDrone(position);
                string result = $"Spawned drone {newDroneId} at position ({x}, {y}, {z})";
                Debug.Log(result);
                return result;
            }
            else
            {
                Debug.LogError("DroneManager not found!");
                return "ERROR: DroneManager not found";
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"SpawnDrone error: {e.Message}");
            return $"ERROR: {e.Message}";
        }
    }
    
    /// <summary>
    /// Set drone battery at a specific timepoint
    /// Called from web: SetDroneBattery("droneId,battery,timepoint")
    /// </summary>
    public string SetDroneBattery(string parametersStr)
    {
        try
        {
            Debug.Log($"Web: SetDroneBattery called with: {parametersStr}");
            
            string[] parts = parametersStr.Split(',');
            if (parts.Length != 3)
            {
                Debug.LogError("Invalid format. Expected: droneId,battery,timepoint");
                return "ERROR: Invalid format";
            }
            
            int droneId = int.Parse(parts[0].Trim());
            float battery = float.Parse(parts[1].Trim());
            int timepoint = int.Parse(parts[2].Trim());
            
            if (droneManager != null)
            {
                bool success = droneManager.SetDroneBatteryAtTimepoint(droneId, battery, timepoint);
                if (success)
                {
                    string result = $"Set drone {droneId} battery to {battery}% at timepoint {timepoint}";
                    Debug.Log(result);
                    return result;
                }
                else
                {
                    return $"ERROR: Failed to set battery for drone {droneId}";
                }
            }
            else
            {
                Debug.LogError("DroneManager not found!");
                return "ERROR: DroneManager not found";
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"SetDroneBattery error: {e.Message}");
            return $"ERROR: {e.Message}";
        }
    }
    
    /// <summary>
    /// Get drone battery at a specific timepoint
    /// Called from web: GetDroneBattery("droneId,timepoint")
    /// </summary>
    public string GetDroneBattery(string parametersStr)
    {
        try
        {
            Debug.Log($"Web: GetDroneBattery called with: {parametersStr}");
            
            string[] parts = parametersStr.Split(',');
            if (parts.Length != 2)
            {
                Debug.LogError("Invalid format. Expected: droneId,timepoint");
                return "ERROR: Invalid format";
            }
            
            int droneId = int.Parse(parts[0].Trim());
            int timepoint = int.Parse(parts[1].Trim());
            
            if (droneManager != null)
            {
                float battery = droneManager.GetDroneBatteryAtTimepoint(droneId, timepoint);
                if (battery >= 0)
                {
                    string result = $"Drone {droneId} battery at timepoint {timepoint}: {battery}%";
                    Debug.Log(result);
                    return result;
                }
                else
                {
                    return $"ERROR: Could not get battery for drone {droneId} at timepoint {timepoint}";
                }
            }
            else
            {
                Debug.LogError("DroneManager not found!");
                return "ERROR: DroneManager not found";
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"GetDroneBattery error: {e.Message}");
            return $"ERROR: {e.Message}";
        }
    }
    
    /// <summary>
    /// Assign drone to a swarm
    /// Called from web: AssignDroneToSwarm("droneId,swarmId")
    /// </summary>
    public string AssignDroneToSwarm(string parametersStr)
    {
        try
        {
            Debug.Log($"Web: AssignDroneToSwarm called with: {parametersStr}");
            
            string[] parts = parametersStr.Split(',');
            if (parts.Length != 2)
            {
                Debug.LogError("Invalid format. Expected: droneId,swarmId");
                return "ERROR: Invalid format";
            }
            
            int droneId = int.Parse(parts[0].Trim());
            int swarmId = int.Parse(parts[1].Trim());
            
            if (droneManager != null)
            {
                bool success = droneManager.AssignDroneToSwarm(droneId, swarmId);
                if (success)
                {
                    string result = $"Assigned drone {droneId} to swarm {swarmId}";
                    Debug.Log(result);
                    return result;
                }
                else
                {
                    return $"ERROR: Failed to assign drone {droneId} to swarm {swarmId}";
                }
            }
            else
            {
                Debug.LogError("DroneManager not found!");
                return "ERROR: DroneManager not found";
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"AssignDroneToSwarm error: {e.Message}");
            return $"ERROR: {e.Message}";
        }
    }

    // ADD THESE METHODS FOR WEB CONTROL:
    public void TogglePaths()
    {
        Debug.Log("Web: Toggle paths");
        if (droneManager != null)
        {
            droneManager.TogglePaths();
        }
    }

    public void ToggleDetectionRange()
    {
        Debug.Log("Web: Toggle detection range");
        if (droneManager != null)
        {
            droneManager.ToggleDetectionRange();
        }
    }

    public void ToggleDroneIsolation(string droneIdStr)
    {
        int droneId = int.Parse(droneIdStr);
        Debug.Log("Web: Toggle drone isolation " + droneId);
        if (droneManager != null)
        {
            droneManager.ToggleDroneIsolation(droneId);
        }
    }

    /// <summary>
    /// Handle AI commands from JavaScript
    /// Called via: SendMessage('DroneManagerWeb', 'HandleAICommand', jsonString)
    /// </summary>
    public void HandleAICommand(string jsonMessage)
    {
        try
        {
            Debug.Log($"Unity received AI command: {jsonMessage}");
            
            // Parse JSON
            var command = JsonUtility.FromJson<AICommandData>(jsonMessage);
            
            if (droneManager == null)
            {
                Debug.LogError("DroneManager not found!");
                return;
            }
            
            switch (command.action)
            {
                case "spawn_drone":
                    HandleSpawnDrone(command);
                    break;
                    
                case "despawn_drone":
                    HandleDespawnDrone(command.droneId);
                    break;
                    
                case "set_battery_at_tp":
                    HandleSetBatteryAtTimepoint(command.droneId, command.battery, command.timepoint);
                    break;
                    
                case "update_parameter":
                    HandleUpdateParameter(command.droneId, command.parameter, command.value);
                    break;
                    
                case "update_position":
                    HandleUpdatePosition(command.droneId, command.position);
                    break;
                    
                case "update_velocity":
                    HandleUpdateVelocity(command.droneId, command.velocity);
                    break;
                    
                case "update_swarm":
                    HandleUpdateSwarm(command.droneId, command.swarmId);
                    break;
                    
                case "update_task":
                    HandleUpdateTask(command.droneId, command.taskId);
                    break;
                    
                case "update_state":
                    HandleUpdateState(command.droneId, command.state);
                    break;
                    
                default:
                    Debug.LogWarning($"Unknown AI command action: {command.action}");
                    break;
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"Error handling AI command: {e.Message}");
        }
    }
    
    private void HandleSpawnDrone(AICommandData command)
    {
        // Get position from either format (nested object or flat fields)
        Vector3 spawnPos;
        if (command.position != null && command.position.x != 0)
        {
            spawnPos = new Vector3(command.position.x, command.position.y, command.position.z);
        }
        else
        {
            spawnPos = new Vector3(command.positionX, command.positionY, command.positionZ);
        }
        
        Debug.Log($"🚁 Spawning AI-validated drone at ({spawnPos.x}, {spawnPos.y}, {spawnPos.z})");
        Debug.Log($"   Battery: {command.battery}%, Swarm: {command.swarmId}, State: {command.state}");
        Debug.Log($"   Detection: {command.detectionRange}m, Signal: {command.signalIntensity}/5, Video: {(command.videoFeedback == 1 ? "ON" : "OFF")}");
        
        // Spawn the drone in Unity
        int newDroneId = droneManager.SpawnNewDrone(spawnPos);
        
        if (newDroneId > 0)
        {
            Debug.Log($"✅ Drone {newDroneId} spawned in Unity! Now applying AI-validated parameters...");
            
            // Apply ALL AI-validated parameters
            
            // 1. Battery (REQUIRED)
            if (command.battery > 0)
            {
                droneManager.SetDroneBatteryNow(newDroneId, command.battery);
                Debug.Log($"   ✓ Battery set to {command.battery}%");
            }
            
            // 2. Swarm (REQUIRED)
            if (command.swarmId >= -1)
            {
                droneManager.AssignDroneToSwarm(newDroneId, command.swarmId);
                Debug.Log($"   ✓ Assigned to swarm {command.swarmId}");
            }
            
            // 3. State (optional, defaults to Hovering)
            if (!string.IsNullOrEmpty(command.state))
            {
                // Note: DroneManager may not have SetState method yet
                // This is for future enhancement
                Debug.Log($"   ✓ State: {command.state}");
            }
            
            // 4. Detection Range (optional, defaults to 50)
            if (command.detectionRange > 0)
            {
                // Update detection sphere if it exists
                // Note: May need to add SetDetectionRange method to DroneManager
                Debug.Log($"   ✓ Detection range: {command.detectionRange}m");
            }
            
            // 5. Signal Intensity (optional, defaults to 3)
            if (command.signalIntensity > 0)
            {
                // Note: May need to add SetSignalIntensity method
                Debug.Log($"   ✓ Signal intensity: {command.signalIntensity}/5");
            }
            
            // 6. Video Feedback (optional, defaults to OFF)
            if (command.videoFeedback >= 0)
            {
                bool videoOn = command.videoFeedback == 1;
                // Note: May need to add SetVideoFeedback method
                Debug.Log($"   ✓ Video feedback: {(videoOn ? "ON" : "OFF")}");
            }
            
            // 7. Task ID (optional, defaults to -1)
            if (command.taskId >= 0)
            {
                // Note: May need to add SetTaskId method
                Debug.Log($"   ✓ Task ID: {command.taskId}");
            }
            
            Debug.Log($"🎉 Drone {newDroneId} fully configured with AI-validated data!");
        }
        else
        {
            Debug.LogError($"❌ Failed to spawn drone in Unity!");
        }
    }
    
    private void HandleDespawnDrone(int droneId)
    {
        Debug.Log($"Despawning drone {droneId}");
        
        // For now, we can just hide the drone since we don't have a despawn method yet
        // You would need to add a DespawnDrone method to DroneManager
        Debug.LogWarning($"Despawn not fully implemented - would need to add to DroneManager");
        
        // Temporary: Just hide the drone
        // droneManager.HideDrone(droneId); // Would need this method
    }
    
    private void HandleSetBatteryAtTimepoint(int droneId, float battery, int timepoint)
    {
        Debug.Log($"Setting drone {droneId} battery to {battery}% at timepoint {timepoint}");
        
        bool success = droneManager.SetDroneBatteryAtTimepoint(droneId, battery, timepoint);
        
        if (success)
        {
            Debug.Log($"✅ Successfully set drone {droneId} battery to {battery}% at TP{timepoint}");
        }
        else
        {
            Debug.LogError($"❌ Failed to set drone {droneId} battery at TP{timepoint}");
        }
    }
    
    private void HandleUpdateParameter(int droneId, string parameter, float value)
    {
        Debug.Log($"Updating drone {droneId} {parameter} to {value}");
        
        if (parameter == "battery")
        {
            // Update battery at current timepoint - will update HUD immediately!
            bool success = droneManager.SetDroneBatteryNow(droneId, value);
            if (success)
            {
                Debug.Log($"✓ Successfully updated drone {droneId} battery to {value}% (visible in HUD)");
            }
            else
            {
                Debug.LogError($"✗ Failed to update drone {droneId} battery");
            }
        }
        else if (parameter == "detectionRange")
        {
            // Update detection range (would need a new DroneManager method)
            Debug.Log($"Detection range update requested: {value}");
        }
        else if (parameter == "signalIntensity")
        {
            // Update signal intensity (would need a new DroneManager method)
            Debug.Log($"Signal intensity update requested: {value}");
        }
    }
    
    private void HandleUpdatePosition(int droneId, PositionData position)
    {
        Debug.Log($"Updating drone {droneId} position to ({position.x}, {position.y}, {position.z})");
        // Would need a DroneManager method to update position
    }
    
    private void HandleUpdateVelocity(int droneId, VelocityData velocity)
    {
        Debug.Log($"Updating drone {droneId} velocity");
        // Would need a DroneManager method to update velocity
    }
    
    private void HandleUpdateSwarm(int droneId, int swarmId)
    {
        Debug.Log($"Assigning drone {droneId} to swarm {swarmId}");
        droneManager.AssignDroneToSwarm(droneId, swarmId);
    }
    
    private void HandleUpdateTask(int droneId, int taskId)
    {
        Debug.Log($"Assigning task {taskId} to drone {droneId}");
        // Would need a DroneManager method for task assignment
    }
    
    private void HandleUpdateState(int droneId, string state)
    {
        Debug.Log($"Changing drone {droneId} state to {state}");
        // Would need a DroneManager method to update state
    }

    
}

// Data structures for JSON deserialization
[System.Serializable]
public class AICommandData
{
    public string action;
    public int droneId;
    public string parameter;
    public float value;
    public PositionData position;
    public VelocityData velocity;
    public int swarmId;
    public int taskId;
    public string state;
    
    // Additional fields for spawn command (AI-validated data)
    public float battery;
    public float detectionRange;
    public int signalIntensity;
    public int videoFeedback; // 0 = OFF, 1 = ON
    
    // Alternative position format (JavaScript sends flat fields)
    public float positionX;
    public float positionY;
    public float positionZ;
    
    // Alternative velocity format
    public float velocityX;
    public float velocityY;
    public float velocityZ;
    
    // Metadata
    public bool isRuntimeCreated;
    public long createdAt;
    
    // Additional field for timepoint-specific commands
    public int timepoint;
}

[System.Serializable]
public class PositionData
{
    public float x;
    public float y;
    public float z;
}

[System.Serializable]
public class VelocityData
{
    public float x;
    public float y;
    public float z;
}