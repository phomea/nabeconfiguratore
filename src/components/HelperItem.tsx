// StillItem.tsx

import * as THREE from "three";

import { Item, colliderBoxes, computeBoundingBox, hasOverlapWithOthers, helpersBoxes, useItems } from "../context/ItemsContext";
import React, { Suspense, useEffect, useRef } from "react";
import { ThreeElements, useFrame, useLoader, useThree } from "@react-three/fiber";

import { DimensionsHelper } from "./DimensionHelper";
import { Edges } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { useCustomization } from "../context/CustomizationContext";
import { useTexture } from "@react-three/drei";

type HelperItemProps = ThreeElements['mesh'] & {
  item: Partial<Item>
  origin?: [number, number, number];
  color?: string;
};

const HelperItem = React.forwardRef<THREE.Mesh, HelperItemProps>(({ item, origin = [0, 0, 0], color: colorProp = "#ffffff", ...meshProps }, forwardedRef) => {
  const { model, position = [0, 0, 0], rotation = [0, 0, 0] } = item;


  const { lastEdit, items, movingItemId } = useItems();


  const isOverlapping = useRef<string | null>(null);

  const isHelper = true;

  const [show, setShow] = React.useState(false);

  useEffect(() => {

    if (!ref.current || !movingItemId) return;
    const box = computeBoundingBox(ref.current, 0, 0, 0);
    // box.translate(new THREE.Vector3(origin[0], origin[1], origin[2]));
    if (isHelper) {
      helpersBoxes.set(item.id, box);
    } else {
      colliderBoxes.set(item.id, computeBoundingBox(ref.current));
      isOverlapping.current = hasOverlapWithOthers(item.id, colliderBoxes.get(item.id)!);
    }

  }, [lastEdit, meshProps, origin, movingItemId]);



  let color = colorProp;
  if (isOverlapping.current) {
    color = "#ff0000"; // Red color for overlapping items
  }



  useEffect(() => {
    if (movingItemId) {
      let s = false;
      items.find(i => i.id === movingItemId)?.behaviors?.forEach(behavior => {
        if (behavior.rules.targets.includes(item.model)) {
          s = true;
        }
      });

      const box = computeBoundingBox(ref.current, 0, 0, 0);


      const overlap = hasOverlapWithOthers(item.id, box, colliderBoxes, true);

      const findItemById = (id: string, list: Item[]): Item | undefined => {
        for (const it of list) {
          if (it.id === id) return it;
          if (it.helpers) {
            const found = findItemById(id, it.helpers);
            if (found) return found;
          }
        }
        return undefined;
      };

      if (overlap) {
        overlap.forEach(overlapId => {
          const objCollided = findItemById(overlapId, items);
          if (objCollided && objCollided.behaviors?.find(b => b.rules.targets.includes(item.model))) {
            s = false;
          }
        });
      }
      setShow(s);
    } else {
      setShow(false);
    }
  }, [movingItemId]);

  const ref = useRef<THREE.Mesh>(null!);
  const refPrimitive = useRef<THREE.Mesh>(null!);

  const setMeshRef = React.useCallback((node: THREE.Mesh | null) => {
    if (node) {
      ref.current = node;
    }

    if (typeof forwardedRef === "function") {
      forwardedRef(node);
      return;
    }

    if (forwardedRef) {
      forwardedRef.current = node;
    }
  }, [forwardedRef]);


  // materiali (hover / selezione / collisione)


  useEffect(() => {
    return () => {
      colliderBoxes.delete(item.id);
      helpersBoxes.delete(item.id);
    }
  }, []);


  const groupRef = useRef<THREE.Group>(null);
  useEffect(() => {
    if (!groupRef.current) return;

    groupRef.current.traverse((obj) => {
      obj.raycast = () => { };
    });
  }, []);
  const boxArgs = item.scale ? item.scale : [0.026, 0.026, 0.026];

  return (
    <>
      <group visible={show} raycast={() => null} ref={groupRef}>

        <mesh
          {...meshProps}
          ref={setMeshRef}

        >
          <group
            rotation={[
              rotation[0],
              rotation[1],
              rotation[2],
            ]}
            ref={refPrimitive}
          >
            {/* <mesh visible={!!movingItemId}>
              <boxGeometry args={item.scale ? item.scale : [0.026, 0.026, 0.026]} />

              <meshBasicMaterial color="black" opacity={movingItemId ? 0.2 : 0} transparent wireframe />
            </mesh> */}

            <mesh>
              <boxGeometry args={boxArgs} />
              {/* volume leggermente visibile */}
              <meshBasicMaterial
                color="black"
                opacity={movingItemId ? 0.01 : 0}
                transparent
              />
              {/* solo contorno, niente linee interne */}
              <Edges
                color="black"
                linewidth={.5}
                threshold={10} // puoi giocare con questo valore se serve
              />
            </mesh>


          </group>
        </mesh>
      </group>
    </>
  );
});

HelperItem.displayName = "HelperItem";

export default HelperItem;
