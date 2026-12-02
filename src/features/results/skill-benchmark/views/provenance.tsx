import { fmtBytes } from "../../format";
import { Card, DataTable, Definitions, Td, Th, ViewSection } from "../../ui";
import { hostedFiles } from "../derive";
import { evidence, rawUrl } from "../evidence";

export function ProvenanceView() {
  const hosted = hostedFiles();
  const allOk = hosted.every((h) => h.ok);
  const s = evidence.source();
  const tested = Object.entries(s.tested_files_match_commit);

  return (
    <div className="space-y-14">
      <ViewSection
        id="source"
        title="Where the files came from"
        intro={
          <p>
            The skills and the checker that were tested are the ones in the public repository at commit{" "}
            <code className="font-mono">{s.commit}</code>. The copy script compared each one with that commit before
            copying anything.
          </p>
        }
      >
        <Card>
          <Definitions
            items={[
              {
                term: "Repository",
                detail: (
                  <a href={`https://${s.repository}`} className="text-gold hover:underline">
                    {s.repository}
                  </a>
                ),
              },
              { term: "Commit", detail: <code className="font-mono">{s.commit}</code> },
              {
                term: "Same as the commit",
                detail: tested.map(([f, ok]) => `${f} ${ok ? "✓" : "✕"}`).join(" · "),
              },
              { term: "Run on", detail: s.run_date },
              { term: "Copied from", detail: s.copied_from },
              { term: "Copied by", detail: <code className="font-mono">{s.copied_by}</code> },
            ]}
          />
        </Card>
      </ViewSection>

      <ViewSection
        id="files"
        title="Every file on this page"
        intro={<p>Each file is hosted unchanged. Its SHA-256 is computed when the site is built and compared with the hash recorded when it was copied.</p>}
      >
        <div
          className={`mb-4 rounded-lg border px-4 py-3 text-sm font-semibold ${allOk ? "border-positive/30 text-positive" : "border-negative/40 text-negative"}`}
        >
          {allOk ? `✓ All ${hosted.length} files match their recorded hash.` : "✕ A file differs from its recorded hash."}
        </div>
        <Card bodyClassName="p-0 sm:p-0">
          <DataTable caption="Hosted files and their hashes" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>File</Th>
                <Th numeric>Size</Th>
                <Th>SHA-256 at build</Th>
                <Th>Matches</Th>
              </tr>
            </thead>
            <tbody>
              {hosted.map((h) => (
                <tr key={h.file}>
                  <Td mono className="text-xs">
                    <a href={rawUrl(h.file)} className="text-gold hover:underline">
                      {h.file}
                    </a>
                  </Td>
                  <Td numeric>{fmtBytes(h.bytes)}</Td>
                  <Td mono className="text-xs">
                    {h.sha256.slice(0, 16)}…
                  </Td>
                  <Td className={h.ok ? "text-positive" : "text-negative"}>{h.ok ? "✓" : "✕"}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </Card>
      </ViewSection>
    </div>
  );
}
