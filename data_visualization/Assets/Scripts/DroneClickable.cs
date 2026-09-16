using UnityEngine;
using System;

public class DroneClickable : MonoBehaviour
{
    public int droneID;
    public Action<int> onClicked;

    void OnMouseDown()
    {
        if (onClicked != null)
            onClicked(droneID);
    }
}
