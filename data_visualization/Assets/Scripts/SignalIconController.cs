using UnityEngine;
using UnityEngine.UI;

public class SignalIconController : MonoBehaviour
{
    public Color goodColor = Color.green;
    public Color warningColor = Color.yellow;
    public Color badColor = Color.red;
    
    private Image icon;
    
    void Awake()
    {
        icon = GetComponent<Image>();
        if (icon == null)
        {
            Debug.LogError("Could not find Image component on SignalIconController GameObject");
        }
        else
        {
            Debug.Log($"SignalIconController initialized on {gameObject.name}");
            // Set initial color to make sure it's working
            icon.color = Color.white;
        }
    }
    
    public void UpdateSignal(int strength)
    {
        Debug.Log($"UpdateSignal called on {gameObject.name} with strength: {strength}");
        
        if (icon == null)
        {
            Debug.LogError($"Icon is null on {gameObject.name}! Trying to get it again...");
            icon = GetComponent<Image>();
            if (icon == null)
            {
                Debug.LogError($"Still couldn't find Image component on {gameObject.name}!");
                return;
            }
        }

        Debug.Log($"Current color before update: {icon.color}");
        
        if (strength == 5)
        {
            icon.color = goodColor;
            Debug.Log($"Set {gameObject.name} color to green (signal=5)");
        }
        else if (strength >= 3)
        {
            icon.color = warningColor;
            Debug.Log($"Set {gameObject.name} color to yellow (signal={strength})");
        }
        else
        {
            icon.color = badColor;
            Debug.Log($"Set {gameObject.name} color to red (signal={strength})");
        }
        
        Debug.Log($"Color after update: {icon.color}");
    }
}