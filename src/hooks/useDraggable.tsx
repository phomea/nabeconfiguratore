// useDraggable.ts
import * as THREE from "three";

import {
  Item,
  colliderBoxes,
  computeBoundingBox,
  useItems,
} from "../context/ItemsContext";

import { DragControls } from "three-stdlib";
import { useCustomization } from "../context/CustomizationContext";
import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

const snapToGrid = (value: number, snap: number) =>
  Math.round(value / snap) * snap;

const hasOverlapWithOthers = (id: string, box: THREE.Box3) => {
  for (const [otherId, otherBox] of colliderBoxes) {
    if (otherId === id) continue;
    if (otherBox.intersectsBox(box)) return true;
  }
  return false;
};

type UseDraggableProps = {
  object: React.RefObject<THREE.Mesh>;
  item: Item;
};

const useDraggable = ({ object, item }: UseDraggableProps) => {
  const { camera, gl } = useThree();
  const { editItem } = useItems();

  const { setMovingObject } = useCustomization();

  useEffect(() => {
    if (!object.current) return;

    const mesh = object.current;

    // sincronizza mesh con la posizione logica *prima* di attivare DragControls
    mesh.position.set(item.position[0], item.position[1], item.position[2]);
    computeBoundingBox(mesh);

    const dragControls = new DragControls([mesh], camera, gl.domElement);

    const initialPosition = mesh.position.clone();



    dragControls.addEventListener("dragstart", (event) => {
      initialPosition.copy(mesh.position.clone());

      event.object.position.set(0, 0, 0);

      // non tocchiamo mesh.position qui, DragControls ha già il suo offset corretto
    });

    dragControls.addEventListener("drag", (event) => {
      event.object.position.set(0, 0, 0); // reset posizione a 0,0,0 per evitare offset di DragControls

      mesh.position.set(0, 0, 0);
      // const { snaps, minY, maxY, minZ, maxZ } = item;

      // // posizione proposta da DragControls in coordinate mondo
      // const p = event.object.position as THREE.Vector3;
      // mesh.position.copy(initialPosition);
      // const prevPos = mesh.position.clone();

      // const delta = new THREE.Vector3().subVectors(p, initialPosition);
      // const newPosition = new THREE.Vector3().addVectors(mesh.position, delta);

      // // snap diretto sulla posizione (niente delta nostro)
      // let newX = snapToGrid(newPosition.x, snaps![0]);
      // let newY = snapToGrid(newPosition.y, snaps![1]);
      // let newZ = snapToGrid(newPosition.z, snaps![2]);

      // if (newY < minY!) newY = minY!;
      // if (newY > maxY!) newY = maxY!;
      // if (newZ < minZ!) newZ = minZ!;
      // if (newZ > maxZ!) newZ = maxZ!;

      // mesh.position.set(newX, newY, newZ);
      // initialPosition.set(newX, newY, newZ);
      // const testBox = computeBoundingBox(mesh);
      // const overlap = hasOverlapWithOthers(item.id, testBox);
      // if (overlap) {
      //   mesh.position.copy(prevPos);
      // }
    });

    dragControls.addEventListener("dragend", () => {
      mesh.position.set(0, 0, 0);

      // const p = mesh.position;
      // // salviamo la posizione finale come fonte di verità
      // editItem(item.id, { position: [p.x, p.y, p.z] });
    });

    return () => {
      dragControls.deactivate();
      dragControls.dispose();
    };
    // item.id basta come dep logica per non ricreare tutto a ogni re-render
  }, [object, camera, gl, item.id]);

  return {
    Controls,
  };
};

export default useDraggable;

const Controls = () => (
  <mesh>
    <circleGeometry args={[0.04, 32]} />
    <meshBasicMaterial
      color="green"
      depthTest={false}
      depthWrite={false}
      transparent
    />
  </mesh>
);
