import StockBarangPage from "./StockBarangPage";

export default function SparepartsPage() {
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

