import StockBarangPage from "./StockBarangPage";

export default function GeneralMaterialPage() {
  return (
    <StockBarangPage
      title="Material Umum"
      tipe="A"
      defaultUnit="unit"
      showTop5={true}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}

