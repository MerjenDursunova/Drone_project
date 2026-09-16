using UnityEngine;

public class FreeCamera : MonoBehaviour
{
    [Header("Movement Settings")]
    public float moveSpeed = 20f;      
    public float fastMoveSpeed = 50f;  
    public float rotateSpeed = 3f;     
    public float zoomSpeed = 500f;
    public float panSpeed = 1f; // Added pan speed

    private Vector3 lastMousePosition;
    private bool isRotating = false;
    private bool isPanning = false;

    void Update()
    {
        HandleKeyboardMovement();
        HandleMouseRotation();
        HandleMousePanning();
        HandleMouseZoom();
    }

    void HandleKeyboardMovement()
    {
        float speed = Input.GetKey(KeyCode.LeftShift) ? fastMoveSpeed : moveSpeed;
        float h = Input.GetAxis("Horizontal"); 
        float v = Input.GetAxis("Vertical");   
        float y = 0;

        if (Input.GetKey(KeyCode.Q)) y = -1;  
        if (Input.GetKey(KeyCode.E)) y = 1;   

        Vector3 move = new Vector3(h, y, v) * speed * Time.deltaTime;
        transform.Translate(move, Space.Self);
    }

    void HandleMouseRotation()
    {
        // Right mouse button for rotation
        if (Input.GetMouseButtonDown(1))
        {
            isRotating = true;
            lastMousePosition = Input.mousePosition;
        }

        if (Input.GetMouseButtonUp(1))
        {
            isRotating = false;
        }

        if (isRotating && Input.GetMouseButton(1))
        {
            Vector3 delta = Input.mousePosition - lastMousePosition;
            float mouseX = delta.x * rotateSpeed * 0.1f;
            float mouseY = -delta.y * rotateSpeed * 0.1f;
            
            transform.eulerAngles += new Vector3(mouseY, mouseX, 0);
            lastMousePosition = Input.mousePosition;
        }
    }

    void HandleMousePanning()
    {
        // Middle mouse button for panning
        if (Input.GetMouseButtonDown(2))
        {
            isPanning = true;
            lastMousePosition = Input.mousePosition;
        }

        if (Input.GetMouseButtonUp(2))
        {
            isPanning = false;
        }

        if (isPanning && Input.GetMouseButton(2))
        {
            Vector3 delta = Input.mousePosition - lastMousePosition;
            Vector3 panMove = new Vector3(-delta.x, -delta.y, 0) * panSpeed * 0.1f;
            
            transform.Translate(panMove, Space.Self);
            lastMousePosition = Input.mousePosition;
        }
    }

    void HandleMouseZoom()
    {
        // Mouse scroll wheel for zoom (works on both mouse and touchpad)
        float scroll = Input.GetAxis("Mouse ScrollWheel");
        if (Mathf.Abs(scroll) > 0.01f)
        {
            transform.Translate(Vector3.forward * scroll * zoomSpeed * Time.deltaTime, Space.Self);
        }
    }

    public void FocusOnPosition(Vector3 targetPosition, float distance = 10f)
    {
        transform.position = targetPosition - transform.forward * distance;
    }

    public void ResetCamera()
    {
        transform.position = new Vector3(0, 10, -20);
        transform.rotation = Quaternion.Euler(20, 0, 0);
    }
}