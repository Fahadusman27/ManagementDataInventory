import React from "react";
import StockBarangPage from "./StockBarangPage";
import { useAuth } from "../../../shared/context/AuthContext";
import MaintenanceState from "../../../shared/components/MaintenanceState";

export default function GeneralMaterialPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <MaintenanceState
        title="General Material"
        description="Halaman General Material sedang dalam pemeliharaan (maintenance) untuk role PPIC. Akses sementara ditutup."
      />
    );
  }

  return (
    <StockBarangPage
      title="General Material"
      tipe="A"
      defaultUnit="ton"
      showTop5={true}       // Top 5 by Group (mengganti daily trend di requirement)
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}