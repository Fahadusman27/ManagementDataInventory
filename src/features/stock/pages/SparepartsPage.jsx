import React from "react";
import StockBarangPage from "./StockBarangPage";
import { useAuth } from "../../../shared/context/AuthContext";
import MaintenanceState from "../../../shared/components/MaintenanceState";

export default function SparepartsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <MaintenanceState
        title="Spareparts"
        description="Halaman Spareparts sedang dalam pemeliharaan (maintenance) untuk role PPIC. Akses sementara ditutup."
      />
    );
  }

  return (
    <StockBarangPage
      title="Spare Part"
      tipe="S"
      defaultUnit="unit"
      showTop5={false}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}
