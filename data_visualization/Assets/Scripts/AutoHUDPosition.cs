using UnityEngine;
using TMPro;
using UnityEngine.UI;

public class AutoHUDPosition : MonoBehaviour
{
    public int droneID = 1;
    public Vector3 offset = new Vector3(0, 2f, 0);
    
    private DroneManager droneManager; // ADD THIS LINE
    private GameObject targetDrone;
    
    [Header("HUD References")]
    public TMP_Text droneIDText;
    public TMP_Text batteryText;
    public TMP_Text stateText;
    public Image signalIcon;
    public Image videoIcon;
    
    [Header("Colors")]
    public Color goodColor = Color.green;
    public Color warningColor = Color.yellow;
    public Color badColor = Color.red;
    
    void Start()
    {
        droneManager = FindObjectOfType<DroneManager>(); // ADD THIS
        FindOurDrone();
        UpdateHUDDisplay();
    }
    
    void LateUpdate()
{
    // Handle isolation system
    if (droneManager != null && droneManager.isolateDrones && droneID != droneManager.isolatedDroneID)
    {
        gameObject.SetActive(false);
        return;
    }
    
    // Ensure we're active and have references
    if (!gameObject.activeInHierarchy) 
        gameObject.SetActive(true);
        
    // Re-initialize if needed (after being hidden)
    if (targetDrone == null || droneManager == null)
    {
        FindOurDrone();
        droneManager = FindObjectOfType<DroneManager>();
    }
    
    if (targetDrone != null)
    {
        transform.position = targetDrone.transform.position + offset;
        
        if (Camera.main != null)
        {
            transform.LookAt(Camera.main.transform);
            transform.Rotate(0, 180, 0);
        }
        
        // ONLY update HUD display every 10 frames to reduce overhead
        if (Time.frameCount % 10 == 0)
        {
            UpdateHUDDisplay();
        }
    }
    else if (Time.frameCount % 60 == 0)
    {
        FindOurDrone();
    }
}
    
    void FindOurDrone()
    {
        string[] possibleNames = {
            $"Drone_{droneID}",
            $"Drone{droneID}",
            $"drone{droneID}",
            $"Drone {droneID}",
            $"drone {droneID}"
        };
        
        foreach (string name in possibleNames)
        {
            targetDrone = GameObject.Find(name);
            if (targetDrone != null) return;
        }
    }
    
    void UpdateHUDDisplay()
{
    if (droneManager == null) return;
    
    if (droneManager.dronePaths.ContainsKey(droneID))
    {
        var path = droneManager.dronePaths[droneID];
        int currentIndex = droneManager.currentIndex.ContainsKey(droneID) ? 
                          droneManager.currentIndex[droneID] : 0;
        
        int dataIndex = Mathf.Min(currentIndex, path.Count - 1);
        
        if (dataIndex < path.Count)
        {
            var currentData = path[dataIndex];
            
            // DEBUG: Check what signal/video data we have
            //Debug.Log($"Drone {droneID} - Signal: {currentData.signalIntensity}, Video: {currentData.videoFeedbackOn}");
            
            if (droneIDText != null) droneIDText.text = $"Drone: {droneID}";
            if (batteryText != null) batteryText.text = $"Battery: {currentData.battery}%";
            if (stateText != null) stateText.text = $"State: {currentData.state} (WP:{currentIndex + 1})";
            
            // FIXED: Use actual CSV data for icons
            if (signalIcon != null)
{
    if (currentData.signalIntensity == 5)
        signalIcon.color = goodColor;
    else if (currentData.signalIntensity >= 3)  // This includes 4 and 3
        signalIcon.color = warningColor;
    else if (currentData.signalIntensity >= 1)  // This includes 2 and 1
        signalIcon.color = badColor;
    else
        signalIcon.color = badColor; // 0 or invalid
}
            
            if (videoIcon != null)
            {
                videoIcon.color = currentData.videoFeedbackOn ? goodColor : badColor;
            }
        }
    }
}
}