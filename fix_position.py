import sys

filepath = r'c:\Users\rt191\Videos\db\frontend\src\pages\EmailBuilder.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Locate the signature block
sig_start_str = "<hr style={{ borderTop: '1px solid #e2e8f0', borderBottom: 'none', margin: '20px 0' }} />\n\n                <div style={{ color: '#334155', fontSize: '15px', fontWeight: '500' }}>"
sig_end_str = "452004, MP\n                </div>"

start_idx = content.find(sig_start_str)
end_idx = content.find(sig_end_str) + len(sig_end_str)

if start_idx != -1 and end_idx != -1:
    sig_block = content[start_idx:end_idx]
    
    # Remove from current location
    content = content[:start_idx] + content[end_idx:]
    
    # Locate insertion point (end of Action Boxes div)
    # The action boxes block ends with a div that closes the flex gap container, then a div that closes the Action Boxes wrapper.
    # We want to insert it right before the div that closes the canvas-card content (around line 422 in the old view).
    
    insert_str = """                      <input 
                        value={pdfBoxTitle} 
                        onChange={(e) => setPdfBoxTitle(e.target.value)} 
                        onClick={(e) => e.stopPropagation()} 
                        style={{ fontSize: '13px', color: '#334155', fontWeight: '600', textAlign: 'center', border: '1px solid transparent', borderBottom: '1px solid #cbd5e1', padding: '2px', width: '100%', background: 'transparent' }}
                      />
                    </div>
                  </div>
                </div>"""
                
    insert_idx = content.find(insert_str) + len(insert_str)
    
    if insert_idx != -1 + len(insert_str):
        # Insert signature block
        content = content[:insert_idx] + "\n\n                " + sig_block + content[insert_idx:]
        
        # Clean up double line breaks where it was removed
        content = content.replace("\n\n\n\n                {/* Manage Box Modal (Popup Card) */}", "\n\n      {/* Manage Box Modal (Popup Card) */}")
        
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print("Signature block successfully moved inside the canvas card!")
    else:
        print("Error: Could not find insertion point.")
else:
    print("Error: Could not find signature block.")
