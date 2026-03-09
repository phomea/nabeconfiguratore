// MatrixContext.tsx

import React from "react";

const CELL_SIZE = 0.025;

// quante celle per lato rispetto a 0 (esempio: da -5 a +5 => 11 celle)
const HALF_CELLS_X = 100;
const HALF_CELLS_Y = 100;

const MATRIX_SIZE_X = HALF_CELLS_X * 2 + 1; // 11
const MATRIX_SIZE_Y = HALF_CELLS_Y * 2 + 1; // 11

export type Matrix = boolean[][];

type MatrixContextType = {
  currentMatrix: Matrix;
  setCurrentMatrix: React.Dispatch<React.SetStateAction<Matrix>>;
  fillMatrix: (x: number, y: number) => void;
  getElementOnMatrix: (x: number, y: number) => boolean | null;
};

const MatrixContext = React.createContext<MatrixContextType | undefined>(
  undefined
);

const createEmptyMatrix = (sizeX: number, sizeY: number): Matrix => {
  return Array.from({ length: sizeX }, () =>
    Array.from({ length: sizeY }, () => false)
  );
};

const worldToMatrixIndex = (x: number, y: number) => {
  const cellX = Math.floor(x / CELL_SIZE);
  const cellY = Math.floor(y / CELL_SIZE);

  const idxX = cellX + HALF_CELLS_X;
  const idxY = cellY + HALF_CELLS_Y;

  //   console.log(
  //     "[worldToMatrixIndex]",
  //     { x, y, cellX, cellY, idxX, idxY },
  //     "bounds:",
  //     { MATRIX_SIZE_X, MATRIX_SIZE_Y }
  //   );

  return { idxX, idxY };
};

export const MatrixProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [currentMatrix, setCurrentMatrix] = React.useState<Matrix>(() =>
    createEmptyMatrix(MATRIX_SIZE_X, MATRIX_SIZE_Y)
  );

  const fillMatrix = React.useCallback((x: number, y: number) => {
    setCurrentMatrix((prev) => {
      const { idxX, idxY } = worldToMatrixIndex(x, y);

      if (
        idxX < 0 ||
        idxY < 0 ||
        idxX >= MATRIX_SIZE_X ||
        idxY >= MATRIX_SIZE_Y
      ) {
        console.warn("[fillMatrix] fuori range:", { idxX, idxY });
        return prev;
      }

      if (prev[idxX][idxY]) {
        console.log("[fillMatrix] già true:", { idxX, idxY });
        return prev;
      }

      const newMatrix = prev.map((row) => [...row]);
      newMatrix[idxX][idxY] = true;

      console.log("[fillMatrix] set true:", { idxX, idxY });

      return newMatrix;
    });
  }, []);


  const getElementOnMatrix = React.useCallback((x: number, y: number): boolean | null => {
    const { idxX, idxY } = worldToMatrixIndex(x, y);

    if (
      idxX < 0 ||
      idxY < 0 ||
      idxX >= MATRIX_SIZE_X ||
      idxY >= MATRIX_SIZE_Y
    ) {
      console.warn("[getElementOnMatrix] fuori range:", { idxX, idxY });
      return null;
    }

    return currentMatrix[idxX][idxY];
  }, [currentMatrix]);

  const contextValue = React.useMemo<MatrixContextType>(() => ({
    currentMatrix,
    setCurrentMatrix,
    fillMatrix,
    getElementOnMatrix
  }), [currentMatrix, fillMatrix, getElementOnMatrix]);

  return (
    <MatrixContext.Provider value={contextValue}>
      {children}
    </MatrixContext.Provider>
  );
};

export const useMatrix = () => {
  const context = React.useContext(MatrixContext);
  if (!context) {
    throw new Error("useMatrix must be used within a MatrixProvider");
  }
  return context;
};

export default MatrixContext;
