'use client';

export default function MissionSlipButton({ mission }) {
    const handlePrintSlip = () => {
        const slipWindow = window.open('', '_blank', 'width=720,height=850');
        if (!slipWindow) return;

        const fieldName = mission.fieldName || mission.field?.name || 'Punjab Field';
        const crop = mission.crop || mission.field?.crop || 'Crop';
        const area = mission.areaAcres || mission.field?.areaAcres || '-';
        const chemical = mission.chemicalName || 'Standard Agrochemical';
        const aiIngredient = mission.activeIngredient || '-';
        const decision = mission.decision || mission.aiResult?.decision || 'GO';
        const sorties = mission.sorties || mission.tankMixPlan?.sorties || '-';
        const chemPerTank = mission.chemicalPerTankMl || mission.tankMixPlan?.chemicalPerTankMl || '-';
        const waterPerTank = mission.waterPerTankL || mission.tankMixPlan?.waterPerTankL || '-';
        const totalVolume = mission.totalSprayVolumeL || mission.tankMixPlan?.totalVolumeL || '-';
        const wind = mission.windSpeedKmh ?? mission.weatherSnapshot?.windSpeedKmh ?? '-';
        const rain = mission.rainProbability ?? mission.weatherSnapshot?.rainProbability ?? '-';
        const summaryEn = mission.englishSummary || mission.aiResult?.englishSummary || '';
        const summaryUr = mission.urduSummary || mission.aiResult?.urduSummary || '';
        const dateStr = new Date(mission.createdAt || Date.now()).toLocaleString('en-PK');

        slipWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>SUA Mission Slip - ${fieldName}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 28px; color: #111827; max-width: 680px; margin: auto; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #065f46; padding-bottom: 12px; }
          .brand { font-size: 20px; font-weight: bold; color: #065f46; }
          .badge { padding: 6px 14px; border-radius: 6px; font-weight: bold; background: #d1fae5; color: #065f46; border: 1px solid #059669; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 18px; }
          .box { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px 14px; }
          .label { font-size: 11px; color: #6b7280; text-transform: uppercase; }
          .val { font-size: 15px; font-weight: bold; margin-top: 3px; }
          .summary { margin-top: 18px; padding: 12px; background: #f9fafb; border-left: 4px solid #059669; font-size: 13px; line-height: 1.5; }
          .urdu { direction: rtl; text-align: right; font-size: 14px; margin-top: 8px; color: #1f2937; }
          .sign { display: flex; justify-content: space-between; margin-top: 36px; padding-top: 12px; border-top: 1px dashed #9ca3af; font-size: 12px; color: #4b5563; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">SUA — DroneSpray AI</div>
            <div style="font-size:12px;color:#4b5563;">Pre-Flight & Tank-Mix Dispatch Slip</div>
          </div>
          <div class="badge">CLEARANCE: ${decision}</div>
        </div>

        <div class="grid">
          <div class="box"><div class="label">Field & Crop</div><div class="val">${fieldName} (${crop} • ${area} ac)</div></div>
          <div class="box"><div class="label">Dispatch Date / Time</div><div class="val">${dateStr}</div></div>
          <div class="box"><div class="label">Chemical & Active Ingredient</div><div class="val">${chemical} (${aiIngredient})</div></div>
          <div class="box"><div class="label">Live Telemetry</div><div class="val">Wind: ${wind} km/h | Rain: ${rain}%</div></div>
          <div class="box"><div class="label">Drone Sorties & Total Volume</div><div class="val">${sorties} Flights • ${totalVolume} L</div></div>
          <div class="box"><div class="label">Per-Tank Mixing Recipe</div><div class="val">${chemPerTank} mL Chemical + ${waterPerTank} L Water</div></div>
        </div>

        <div class="summary">
          <strong>AI Flight & Agronomic Advisory:</strong><br/>
          ${summaryEn}
          ${summaryUr ? `<div class="urdu">${summaryUr}</div>` : ''}
        </div>

        <div class="sign">
          <div>Drone Pilot / Operator Signature: ___________________</div>
          <div>Farm Supervisor Verification: ___________________</div>
        </div>

        <div style="margin-top:20px;text-align:center;">
          <button onclick="window.print()" style="padding:10px 20px;background:#065f46;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;">
            Print / Save as PDF
          </button>
        </div>
      </body>
      </html>
    `);
        slipWindow.document.close();
    };

    return (
        <button
            type="button"
            onClick={handlePrintSlip}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition"
        >
            Print Mission Slip
        </button>
    );
}