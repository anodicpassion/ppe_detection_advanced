export default function SettingsPage() {
  return (
    <div className="container-page space-y-4">
      <div className="card p-4">
        <div className="title">Settings</div>
        <div className="subtle">Configure camera, model and integrations</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="title text-xl mb-3">Camera Configuration</div>
          <div className="space-y-3">
            <div>
              <label className="subtle">Camera Source</label>
              <input className="input w-full" placeholder="0 (webcam) or rtsp://..." />
            </div>
            <div>
              <label className="subtle">Resolution</label>
              <input className="input w-full" placeholder="1280x720" />
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="title text-xl mb-3">Model Settings</div>
          <div className="space-y-3">
            <div>
              <label className="subtle">Confidence Threshold</label>
              <input className="input w-full" type="number" min="0" max="1" step="0.05" defaultValue="0.25" />
            </div>
            <div>
              <label className="subtle">Classes (comma separated)</label>
              <input className="input w-full" placeholder="Person, Hardhat, NO-Hardhat, Safety Vest, Gloves, Mask" />
            </div>
          </div>
        </div>

        <div className="card p-4 md:col-span-2">
          <div className="title text-xl mb-3">WhatsApp Integration</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="subtle">API Token</label>
              <input className="input w-full" placeholder="Your WhatsApp API token" />
            </div>
            <div>
              <label className="subtle">Recipient Number</label>
              <input className="input w-full" placeholder="+11234567890" />
            </div>
            <div className="flex items-end">
              <button className="btn btn-primary w-full">Save</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

