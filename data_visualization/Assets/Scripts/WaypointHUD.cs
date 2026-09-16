using UnityEngine;
using TMPro;
using UnityEngine.UI;

public class WaypointHUD : MonoBehaviour
{
    public int droneID;
    public int waypointNumber;
    
    [Header("HUD References")]
    public TMP_Text droneIDText;
    public TMP_Text batteryText;
    public TMP_Text stateText;
    public TMP_Text waypointText;
    
    private DroneManager droneManager;
    private bool isActive = false;
    
    void Start()
    {
        droneManager = FindObjectOfType<DroneManager>();
        UpdateHUDDisplay();
        SetVisible(false); // Start hidden
    }
    
    void Update()
    {
        if (droneManager != null && droneManager.drones.ContainsKey(droneID))
        {
            // Check if drone is at this waypoint
            GameObject drone = droneManager.drones[droneID];
            float distance = Vector3.Distance(transform.position, drone.transform.position);
            
            // Show HUD when drone is close to this waypoint
            bool shouldBeActive = distance < 5f; // 5 meter radius
            
            if (shouldBeActive != isActive)
            {
                SetVisible(shouldBeActive);
                if (shouldBeActive)
                {
                    UpdateHUDDisplay();
                }
            }
        }
    }
    
    void UpdateHUDDisplay()
    {
        if (droneManager != null && droneManager.dronePaths.ContainsKey(droneID))
        {
            var path = droneManager.dronePaths[droneID];
            if (waypointNumber - 1 < path.Count)
            {
                var waypointData = path[waypointNumber - 1];
                
                if (droneIDText != null) droneIDText.text = $"Drone: {droneID}";
                if (batteryText != null) batteryText.text = $"Battery: {waypointData.battery}%";
                if (stateText != null) stateText.text = $"State: {waypointData.state}";
                if (waypointText != null) waypointText.text = $"Waypoint: {waypointNumber}";
            }
        }
    }
    
    void SetVisible(bool visible)
    {
        isActive = visible;
        // Enable/disable all renderers
        foreach (var renderer in GetComponentsInChildren<Renderer>())
        {
            renderer.enabled = visible;
        }
        // Enable/disable all canvas elements
        foreach (var canvas in GetComponentsInChildren<Canvas>())
        {
            canvas.enabled = visible;
        }
    }
}