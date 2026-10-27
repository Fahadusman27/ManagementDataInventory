import React from "react";
import StockBarangPage from "./StockBarangPage";
import { useAuth } from "../../../shared/context/AuthContext";
import MaintenanceState from "../../../shared/components/MaintenanceState";

export default function FinishingMaterialPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <MaintenanceState
        title="Finishing Material"
        description="Halaman Finishing Material sedang dalam pemeliharaan (maintenance) untuk role PPIC. Akses sementara ditutup."
      />
    );
  }

  return (
    <StockBarangPage
      title="Finishing Material"
      tipe="P"
      defaultUnit="ton"
      showTop5={false}
      showUsagePie={true}   // pie by Item
      showDeptUsage={false}
    />
  );
}