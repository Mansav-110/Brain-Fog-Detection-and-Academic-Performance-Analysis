import { useState, useEffect } from "react";
import { type StudentRecord } from "./data-types";
import { api } from "./api";

let _data: StudentRecord[] = [];
const _listeners: Set<() => void> = new Set();

export function setData(data: StudentRecord[]) {
  _data = data;
  _listeners.forEach((fn) => fn());
}

export function getData(): StudentRecord[] {
  return _data;
}

export function subscribe(fn: () => void) {
  _listeners.add(fn);
  return () => {
    _listeners.delete(fn);
  };
}

export function useDataStore() {
  const [data, setLocalData] = useState(_data);
  useEffect(() => {
    setLocalData(_data);
    return subscribe(() => setLocalData([..._data]));
  }, []);
  return data;
}

export async function refreshStoredData() {
  const data = await api.getStudents();
  setData(data);
  return data;
}
