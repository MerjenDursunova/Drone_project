using UnityEngine;
using System.Collections.Generic;

public class DroneManagerMaterialPool : MonoBehaviour
{
    private static Dictionary<Color, Material> materialPool = new Dictionary<Color, Material>();
    private static Dictionary<Material, List<Material>> materialInstances = new Dictionary<Material, List<Material>>();

    public static Material GetColoredMaterial(Material baseMaterial, Color color)
    {
        // Try to find existing material with this color
        if (materialPool.TryGetValue(color, out Material existingMat))
        {
            return existingMat;
        }

        // Create new material
        Material newMat = new Material(baseMaterial);
        newMat.color = color;
        materialPool[color] = newMat;
        
        // Track this instance
        if (!materialInstances.ContainsKey(baseMaterial))
        {
            materialInstances[baseMaterial] = new List<Material>();
        }
        materialInstances[baseMaterial].Add(newMat);
        
        return newMat;
    }

    public static void CleanupMaterials()
    {
        foreach (var materials in materialInstances.Values)
        {
            foreach (var mat in materials)
            {
                if (mat != null)
                {
                    Destroy(mat);
                }
            }
            materials.Clear();
        }
        materialInstances.Clear();
        materialPool.Clear();
    }

    private void OnDestroy()
    {
        CleanupMaterials();
    }

    private void OnApplicationQuit()
    {
        CleanupMaterials();
    }
}