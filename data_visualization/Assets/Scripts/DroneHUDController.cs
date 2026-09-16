using UnityEngine;
using UnityEngine.UI;
using TMPro;

public class DroneHUDManager : MonoBehaviour
{
    [Header("HUD Elements - Will Auto Assign")]
    public TMP_Text droneIDText;
    public TMP_Text batteryText;
    public TMP_Text stateText;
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

    private Image backgroundPanel;

    void Start()
    {
        // Auto-find all child components
        FindHUDComponents();
        
        // Set up the HUD background and layout
        SetupHUD();
    }

    void SetupHUD()
    {
        // Create background panel if it doesn't exist
        if (backgroundPanel == null)
        {
            GameObject panelObj = new GameObject("HUD_Background");
            panelObj.transform.SetParent(transform, false);
            backgroundPanel = panelObj.AddComponent<Image>();
            backgroundPanel.color = backgroundColor;
            
            // Set panel behind other elements
            panelObj.transform.SetAsFirstSibling();
            
            // Set up rect transform
            RectTransform panelRect = panelObj.GetComponent<RectTransform>();
            panelRect.sizeDelta = new Vector2(180, 100);
            panelRect.localPosition = Vector3.zero;
        }
    }

    void FindHUDComponents()
    {
        // Find each component by name
        droneIDText = transform.Find("DroneIDText")?.GetComponent<TMP_Text>();
        batteryText = transform.Find("BatteryText")?.GetComponent<TMP_Text>();
        stateText = transform.Find("StateText")?.GetComponent<TMP_Text>();
        signalText = transform.Find("SignalText")?.GetComponent<TMP_Text>();
        videoText = transform.Find("VideoText")?.GetComponent<TMP_Text>();
        detectionText = transform.Find("DetectionText")?.GetComponent<TMP_Text>();
        signalIcon = transform.Find("SignalIcon")?.GetComponent<Image>();
        videoIcon = transform.Find("VideoIcon")?.GetComponent<Image>();
        batteryFill = transform.Find("BatteryFill")?.GetComponent<Image>();
        
        // If any text components are missing, create them
        if (droneIDText == null) droneIDText = CreateTextElement("DroneIDText", new Vector2(0, 30), 16, TextAlignmentOptions.Center);
        if (stateText == null) stateText = CreateTextElement("StateText", new Vector2(0, 10), 12, TextAlignmentOptions.Center);
        if (batteryText == null) batteryText = CreateTextElement("BatteryText", new Vector2(-60, -10), 10, TextAlignmentOptions.Left);
        if (signalText == null) signalText = CreateTextElement("SignalText", new Vector2(-60, -30), 10, TextAlignmentOptions.Left);
        if (videoText == null) videoText = CreateTextElement("VideoText", new Vector2(40, -10), 10, TextAlignmentOptions.Left);
        if (detectionText == null) detectionText = CreateTextElement("DetectionText", new Vector2(40, -30), 10, TextAlignmentOptions.Left);
        
        // Create icons if they don't exist
        if (signalIcon == null) signalIcon = CreateIcon("SignalIcon", new Vector2(-70, -30), new Vector2(12, 12));
        if (videoIcon == null) videoIcon = CreateIcon("VideoIcon", new Vector2(30, -10), new Vector2(12, 12));
        if (batteryFill == null) batteryFill = CreateBatteryFill();
    }
    
    TMP_Text CreateTextElement(string name, Vector2 position, int fontSize, TextAlignmentOptions alignment)
    {
        GameObject textObj = new GameObject(name);
        textObj.transform.SetParent(transform, false);
        
        TMP_Text textComp = textObj.AddComponent<TextMeshProUGUI>();
        textComp.fontSize = fontSize;
        textComp.alignment = alignment;
        textComp.color = Color.white;
        textComp.font = Resources.Load<TMP_FontAsset>("Fonts & Materials/LiberationSans SDF");
        textComp.fontStyle = FontStyles.Bold;
        
        RectTransform rect = textObj.GetComponent<RectTransform>();
        rect.sizeDelta = new Vector2(100, 20);
        rect.localPosition = position;
        
        return textComp;
    }
    
    Image CreateIcon(string name, Vector2 position, Vector2 size)
    {
        GameObject iconObj = new GameObject(name);
        iconObj.transform.SetParent(transform, false);
        
        Image img = iconObj.AddComponent<Image>();
        img.rectTransform.sizeDelta = size;
        img.rectTransform.localPosition = position;
        
        return img;
    }
    
    Image CreateBatteryFill()
    {
        GameObject fillObj = new GameObject("BatteryFill");
        fillObj.transform.SetParent(transform, false);
        
        Image fill = fillObj.AddComponent<Image>();
        fill.rectTransform.sizeDelta = new Vector2(40, 6);
        fill.rectTransform.localPosition = new Vector2(-40, -20);
        fill.color = goodColor;
        
        return fill;
    }

    public void UpdateDroneID(string id)
    {
        if (droneIDText != null)
            droneIDText.text = $"Drone {id}";
    }
    
    public void UpdateBattery(float percent)
    {
        if (batteryText != null)
        {
            batteryText.text = $"Battery: {percent}%";
            
            // Update battery fill
            if (batteryFill != null)
            {
                float fillAmount = Mathf.Clamp01(percent / 100f);
                batteryFill.rectTransform.sizeDelta = new Vector2(40 * fillAmount, 6);
                batteryFill.color = percent > 50f ? goodColor : 
                                  (percent > 20f ? warningColor : badColor);
            }
        }
    }
    
    public void UpdateState(string state)
    {
        if (stateText != null)
            stateText.text = state;
    }
    
    public void UpdateSignalStrength(int strength)
    {
        if (signalIcon == null || signalText == null) return;

        // Update signal icon color
        if (strength == 5)
            signalIcon.color = goodColor;
        else if (strength >= 3)
            signalIcon.color = warningColor;
        else
            signalIcon.color = badColor;
            
        // Update signal text
        signalText.text = $"Signal: {strength}/5";
    }
    
    public void UpdateVideoStatus(bool isActive)
    {
        if (videoIcon != null && videoText != null)
        {
            videoIcon.color = isActive ? goodColor : badColor;
            videoText.text = $"Video: {(isActive ? "ON" : "OFF")}";
        }
    }
    
    public void UpdateDetectionRange(float range)
    {
        if (detectionText != null)
            detectionText.text = $"Range: {range:F0}m";
    }
}