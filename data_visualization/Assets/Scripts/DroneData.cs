using UnityEngine;

public class DroneData : MonoBehaviour
{
    public float battery = 100f;
    public string state = "Idle";
    public int signalStrength = 5;
    public bool videoActive = true;
    
    // Simple method to simulate data changes
    public void SimulateDataUpdate()
    {
        battery = Mathf.Max(0, battery - 0.1f); // Slowly drain battery
        signalStrength = Random.Range(3, 6); // Random signal 3-5
        videoActive = battery > 20f; // No video if battery low
    }
}