using UnityEngine;
using UnityEngine.UI;

public class IconController : MonoBehaviour
{
    [Header("Icon References")]
    public Image signalIcon;
    public Image videoIcon;
    
    [Header("Signal Icon Colors")]
    public Color signalGoodColor = Color.green;     // For signal strength 5
    public Color signalWarningColor = Color.yellow; // For signal strength 3-4
    public Color signalBadColor = Color.red;       // For signal strength 1-2
    
    [Header("Video Icon Colors")]
    public Color goodColor = Color.green;  // For active video
    public Color badColor = Color.red;     // For inactive video
    
    [Header("Drone Settings")]
    public int droneID = 1;
    
    private DroneManager droneManager;
    
    void Start()
    {
        droneManager = FindObjectOfType<DroneManager>();
        if (droneManager == null)
        {
            Debug.LogError("Could not find DroneManager!");
        }
        
        if (signalIcon == null)
        {
            Debug.LogError("Signal Icon is not assigned in inspector!");
        }
        else
        {
            Debug.Log($"Initial signal icon color: {signalIcon.color}");
        }
        
        if (videoIcon == null)
        {
            Debug.LogError("Video Icon is not assigned in inspector!");
        }
    }
    
    void Update()
    {
        UpdateIconsFromCSV();
    }
    
    void UpdateIconsFromCSV()
{
        Debug.Log($"UpdateIconsFromCSV called for drone {droneID}");
        
        if (droneManager == null)
        {
            Debug.LogError("DroneManager is null!");
            return;
        }

        if (!droneManager.dronePaths.ContainsKey(droneID))
        {
            Debug.LogError($"No path found for drone {droneID}");
            return;
        }

        var path = droneManager.dronePaths[droneID];
        int currentIndex = droneManager.currentIndex.ContainsKey(droneID) ? 
                          droneManager.currentIndex[droneID] : 0;
        
        Debug.Log($"Current index for drone {droneID}: {currentIndex}, Path count: {path.Count}");

        if (currentIndex < path.Count)
        {
            var currentData = path[currentIndex];
            
            // Update signal icon
            if (signalIcon != null)
            {
                Debug.Log($"Signal icon found. Current color: {signalIcon.color}");
                Debug.Log($"Signal strength: {currentData.signalIntensity}");
                
                Color newColor;
                if (currentData.signalIntensity == 5)
                {
                    newColor = signalGoodColor;
                    Debug.Log("Should be green");
                }
                else if (currentData.signalIntensity >= 3)
                {
                    newColor = signalWarningColor;
                    Debug.Log("Should be yellow");
                }
                else
                {
                    newColor = signalBadColor;
                    Debug.Log("Should be red");
                }
                
                signalIcon.color = newColor;
                Debug.Log($"Set new color: {newColor}. Actual color after setting: {signalIcon.color}");
            }
            else
            {
                Debug.LogError("Signal icon reference is missing! Check the Inspector.");
            }
            
            // Update video icon
            if (videoIcon != null)
            {
                videoIcon.color = currentData.videoFeedbackOn ? goodColor : badColor;
            }
        }
    }
}