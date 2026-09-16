using System.Collections.Generic;
using UnityEngine;

public class HUDPositioner : MonoBehaviour
{
    [System.Serializable]
    public class DroneHUD
    {
        public GameObject hudCanvas;
        public int droneID;
        public Vector3 offset = new Vector3(0, 2f, 0); // 2 units above drone
    }
    
    public DroneHUD[] droneHUDs;
    
    void Start()
    {
        PositionAllHUDs();
    }
    
    void PositionAllHUDs()
    {
        // Safely find drones by name prefix (avoid relying on a specific tag)
        GameObject[] allObjects = GameObject.FindObjectsOfType<GameObject>();
        List<GameObject> allDrones = new List<GameObject>();
        foreach (var go in allObjects)
        {
            if (go.name.StartsWith("Drone_"))
                allDrones.Add(go);
        }

        foreach (DroneHUD droneHUD in droneHUDs)
        {
            // Find the drone with matching ID
            GameObject targetDrone = FindDroneByID(allDrones.ToArray(), droneHUD.droneID);
            
            if (targetDrone != null && droneHUD.hudCanvas != null)
            {
                // Position HUD above drone
                droneHUD.hudCanvas.transform.position = targetDrone.transform.position + droneHUD.offset;
                Debug.Log($"Positioned HUD for Drone {droneHUD.droneID}");
            }
            else
            {
                Debug.LogWarning($"HUDPositioner: Could not find drone GameObject for ID {droneHUD.droneID}");
            }
        }
    }
    
    GameObject FindDroneByID(GameObject[] drones, int id)
    {
        foreach (GameObject drone in drones)
        {
            if (drone.name.Contains(id.ToString()))
                return drone;
        }
        return null;
    }
}