using UnityEngine;
using UnityEngine.UI;

public class VideoIconController : MonoBehaviour
{
    public Color activeColor = Color.green;
    public Color inactiveColor = Color.red;
    
    private Image icon;
    
    void Start()
    {
        icon = GetComponent<Image>();
    }
    
    public void UpdateVideo(bool isActive)
    {
        if (icon != null)
        {
            icon.color = isActive ? activeColor : inactiveColor;
        }
    }
}