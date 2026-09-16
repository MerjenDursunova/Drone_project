using UnityEngine;
using TMPro;
using UnityEngine.UI;

public class SimpleDroneHUD : MonoBehaviour
{
    public int droneID = 1;
    public Vector3 offset = new Vector3(0, 2.5f, 0);
    
    [Header("HUD References")]
    public Canvas hudCanvas;
    public TMP_Text droneIDText;
    public TMP_Text stateText;
    public TMP_Text batteryText;
    public TMP_Text signalText;
    public TMP_Text videoText;
    public TMP_Text detectionText;
    public Image signalIcon;
    public Image videoIcon;
    public Image batteryFill;

    [Header("Colors")]
    public Color goodColor = new Color(0.2f, 0.8f, 0.2f); // Green
    public Color warningColor = new Color(1f, 0.8f, 0f);  // Yellow
    public Color badColor = new Color(1f, 0.2f, 0.2f);    // Red
    public Color backgroundColor = new Color(0f, 0f, 0f, 0.7f);
    
    private DroneManager droneManager;
    private GameObject targetDrone;
    private Image backgroundPanel;
    
    void Start()
    {
        droneManager = FindObjectOfType<DroneManager>();
        InitializeHUD();
        FindOurDrone();
        UpdateHUD();
    }
    
    void InitializeHUD()
    {
        // Create background panel
        GameObject panelObj = new GameObject("HUD_Background");
        panelObj.transform.SetParent(transform, false);
        
        // Add background image
        backgroundPanel = panelObj.AddComponent<Image>();
        backgroundPanel.color = backgroundColor;
        
        // Set up rect transform
        RectTransform panelRect = panelObj.GetComponent<RectTransform>();
        panelRect.sizeDelta = new Vector2(200, 100);
        panelRect.localPosition = Vector3.zero;
        
        // Create text elements
        droneIDText = CreateTextElement("DroneID_Text", new Vector2(0, 40), 18, TextAlignmentOptions.Center);
        stateText = CreateTextElement("State_Text", new Vector2(0, 15), 14, TextAlignmentOptions.Center);
        batteryText = CreateTextElement("Battery_Text", new Vector2(-60, -10), 12, TextAlignmentOptions.Left);
        signalText = CreateTextElement("Signal_Text", new Vector2(-60, -30), 12, TextAlignmentOptions.Left);
        videoText = CreateTextElement("Video_Text", new Vector2(60, -10), 12, TextAlignmentOptions.Left);
        detectionText = CreateTextElement("Detection_Text", new Vector2(60, -30), 12, TextAlignmentOptions.Left);
        
        // Create battery fill
        GameObject batteryObj = new GameObject("Battery_Fill");
        batteryObj.transform.SetParent(transform, false);
        batteryFill = batteryObj.AddComponent<Image>();
        batteryFill.color = goodColor;
        RectTransform batteryRect = batteryObj.GetComponent<RectTransform>();
        batteryRect.sizeDelta = new Vector2(40, 8);
        batteryRect.localPosition = new Vector3(-60, -20, 0);
        batteryRect.anchorMin = new Vector2(0, 0.5f);
        batteryRect.anchorMax = new Vector2(0, 0.5f);
        batteryRect.pivot = new Vector2(0, 0.5f);
        
        // Create icons
        signalIcon = CreateIcon("Signal_Icon", new Vector2(-80, -30));
        videoIcon = CreateIcon("Video_Icon", new Vector2(40, -10));
    }
    
    TMP_Text CreateTextElement(string name, Vector2 position, int fontSize, TextAlignmentOptions alignment)
    {
        GameObject textObj = new GameObject(name);
        textObj.transform.SetParent(transform, false);
        
        TMP_Text textComp = textObj.AddComponent<TextMeshProUGUI>();
        textComp.fontSize = fontSize;
        textComp.alignment = alignment;
        textComp.color = Color.white;
        
        RectTransform rect = textObj.GetComponent<RectTransform>();
        rect.sizeDelta = new Vector2(160, 20);
        rect.localPosition = position;
        
        return textComp;
    }
    
    Image CreateIcon(string name, Vector2 position)
    {
        GameObject iconObj = new GameObject(name);
        iconObj.transform.SetParent(transform, false);
        
        Image img = iconObj.AddComponent<Image>();
        img.rectTransform.sizeDelta = new Vector2(16, 16);
        img.rectTransform.localPosition = position;
        
        return img;
    }
    
    void LateUpdate()
    {
        if (targetDrone != null)
        {
            transform.position = targetDrone.transform.position + offset;
            
            if (Camera.main != null)
            {
                transform.LookAt(Camera.main.transform);
                transform.Rotate(0, 180, 0);
            }
            
            UpdateHUD();
        }
    }
    
    void FindOurDrone()
    {
        string droneName = $"Drone{droneID}";
        targetDrone = GameObject.Find(droneName);
    }
    
    void UpdateHUD()
{
    if (droneManager != null && droneManager.dronePaths.ContainsKey(droneID))
    {
        var path = droneManager.dronePaths[droneID];
        int currentIndex = droneManager.currentIndex.ContainsKey(droneID) ? 
                          droneManager.currentIndex[droneID] : 0;
        
        if (currentIndex < path.Count)
        {
            var currentData = path[currentIndex];
            
            // Update text elements
            if (droneIDText != null) 
                droneIDText.text = $"Drone {droneID}";
                
            if (stateText != null) 
                stateText.text = $"{currentData.state}";
                
            if (batteryText != null) 
                batteryText.text = $"Battery: {currentData.battery}%";
                
            if (signalText != null) 
                signalText.text = $"Signal: {currentData.signalIntensity}/5";
                
            if (videoText != null) 
                videoText.text = $"Video: {(currentData.videoFeedbackOn ? "ON" : "OFF")}";
                
            if (detectionText != null && currentData.detectionRange > 0) 
                detectionText.text = $"Range: {currentData.detectionRange}m";
            
            // Update battery fill
            if (batteryFill != null)
            {
                float batteryPercent = currentData.battery / 100f;
                batteryFill.rectTransform.sizeDelta = new Vector2(40 * batteryPercent, 8);
                batteryFill.color = batteryPercent > 0.5f ? goodColor : 
                                   (batteryPercent > 0.2f ? warningColor : badColor);
            }
            
            // Update signal icon
            if (signalIcon != null)
            {
                signalIcon.color = currentData.signalIntensity == 5 ? goodColor : 
                                 (currentData.signalIntensity >= 3 ? warningColor : badColor);
            }
            
            // Update video icon
            if (videoIcon != null)
            {
                videoIcon.color = currentData.videoFeedbackOn ? goodColor : badColor;
                videoIcon.sprite = currentData.videoFeedbackOn ? 
                    Resources.Load<Sprite>("Icons/video_on") : 
                    Resources.Load<Sprite>("Icons/video_off");
            }
            
            // Update signal icon sprite based on signal strength
            if (signalIcon != null)
            {
                string signalSprite = "signal_5";
                if (currentData.signalIntensity <= 2) signalSprite = "signal_1";
                else if (currentData.signalIntensity <= 4) signalSprite = "signal_3";
                
                signalIcon.sprite = Resources.Load<Sprite>($"Icons/{signalSprite}");
            }
        }
    }
}
}