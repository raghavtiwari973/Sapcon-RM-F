import sys

with open(r'src/pages/EmailBuilder.jsx', 'r', encoding='utf-8') as f:
    code = f.read()

code = code.replace("const { id } = useParams();", "const { templateId: routeTemplateId, id } = useParams();")
code = code.replace("const templateId = id || 'new';", "const templateId = routeTemplateId || id || 'new';")
code = code.replace("const res = await api.get('/products');", "const res = await api.get('/products', { params: { limit: 500 } });")
code = code.replace("const res = await api.get('/reports/pdf/public');", "const res = await api.get('/email-marketing/media');")
code = code.replace("setMediaAssets(res.data.data.files || []);", "setMediaAssets(res.data.data.assets || res.data.data.files || res.data.data || []);")
code = code.replace("await api.post('/reports/upload'", "await api.post('/email-marketing/media'")
code = code.replace("alert('Upload failed');", "alert('Upload failed: ' + (err.response?.data?.message || err.message));")
code = code.replace('<div className="email-builder-layout">', '<div className="email-builder-layout" style={{ height: "calc(100vh - 80px)" }}>')
code = code.replace('<header className="builder-header">', '<header className="builder-header-glass">')
code = code.replace('<main className="builder-workspace" style={{ gridTemplateColumns: \'1fr 320px\' }}>', '<main className="builder-workspace" style={{ gridTemplateColumns: \'1fr 320px\', minHeight: 0, flex: 1, overflow: \'hidden\' }}>')
code = code.replace('<section className="builder-pane center-canvas" style={{ background: \'#f1f5f9\' }}>', '<section className="builder-pane center-canvas" style={{ background: \'#f1f5f9\', overflowY: \'auto\', height: \'100%\' }}>')
code = code.replace('<aside className="builder-pane right-pane" style={{ borderLeft: \'1px solid #e2e8f0\' }}>', '<aside className="builder-pane right-pane" style={{ borderLeft: \'1px solid #e2e8f0\', height: \'100%\', overflowY: \'auto\' }}>')
code = code.replace("i.name || i.title", "i.productName || i.name || i.title")
code = code.replace("item.name || item.title", "item.productName || item.name || item.title")
code = code.replace("p.name || p.title", "p.productName || p.name || p.title")
code = code.replace("item.images[0].url || item.images[0]", "item.images[0].url || item.images[0].imagePath || item.images[0]")
code = code.replace("p.images?.[0]?.url || p.images?.[0]", "p.images?.[0]?.url || p.images?.[0]?.imagePath || p.images?.[0]")

# New greetingText feature
code = code.replace("const [subjectLine, setSubjectLine] = useState('');", "const [subjectLine, setSubjectLine] = useState('');\n  const [greetingText, setGreetingText] = useState('Dear {{name}},');")
code = code.replace("setSstBody(layout.sstBody || '');", "setSstBody(layout.sstBody || '');\n            setGreetingText(layout.greetingText || 'Dear {{name}},');")
code = code.replace("subjectLine, sstLogo, sstBody, sstProducts", "subjectLine, sstLogo, sstBody, greetingText, sstProducts")
code = code.replace("<h3 style={{ color: '#1f2937', marginBottom: '20px', fontSize: '16px', fontWeight: 'normal' }}>Dear {{name}},</h3>", "<input value={greetingText} onChange={e => setGreetingText(e.target.value)} style={{ color: '#1f2937', marginBottom: '20px', fontSize: '16px', fontWeight: 'normal', border: 'none', background: 'transparent', outline: 'none', width: '100%' }} title=\"You can use variables like {{name}}, {{company}}, {{industry}}\" />")
code = code.replace("<h3 style=\"color: #1f2937; margin-bottom: 20px; font-size: 16px; font-weight: normal;\">Dear {{name}},</h3>", "<h3 style=\"color: #1f2937; margin-bottom: 20px; font-size: 16px; font-weight: normal;\">${greetingText}</h3>")
code = code.replace('                  Dear {"{{name}}"},', '                  <input value={greetingText} onChange={e => setGreetingText(e.target.value)} style={{ color: \'#334155\', fontSize: \'15px\', fontWeight: \'500\', border: \'none\', background: \'transparent\', outline: \'none\', width: \'100%\', marginBottom: \'10px\' }} title=\"You can use variables like {{name}}, {{company}}, {{industry}}\" />')

with open(r'src/pages/EmailBuilder.jsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("Done")
