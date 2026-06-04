import os
import re

dir_path = r'c:\xampp\htdocs\Coursera_Generator'
files = [f for f in os.listdir(dir_path) if f.endswith('.html') and f != 'index.html']

for filename in files:
    filepath = os.path.join(dir_path, filename)
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if 'handleExportPNG' in content:
        continue

    # 1. Add html2canvas script
    if 'html2canvas.min.js' not in content:
        content = content.replace('</head>', '    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>\n</head>')

    # 2. Identify export function and SVG target
    export_fn_match = re.search(r'(const (handleExport|downloadSVG|exportSVG|handleDownload) = \(.*?\) => \{)', content)
    if not export_fn_match:
        continue
    
    fn_name = export_fn_match.group(2)
    
    # Identify target ID
    svg_id_match = re.search(r'id=["\']([^"\']+-svg|main-svg|process-svg|infographic-frame|v-svg)["\']', content)
    if svg_id_match:
        target_id_code = f"document.getElementById('{svg_id_match.group(1)}')"
    elif 'svgRef' in content:
        target_id_code = "svgRef.current"
    else:
        target_id_code = "document.querySelector('svg')"

    png_fn = f"""
            const handleExportPNG = () => {{
                const target = {target_id_code};
                html2canvas(target, {{
                    scale: 2,
                    useCORS: true,
                    backgroundColor: '#ffffff'
                }}).then(canvas => {{
                    const url = canvas.toDataURL('image/png');
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = '{filename.replace(".html", "")}.png';
                    a.click();
                }});
            }};
    """
    
    # Insert the function
    content = content.replace(export_fn_match.group(1), png_fn + "\n            " + export_fn_match.group(1))

    # 3. Add the button
    # Look for button that calls the original function
    button_pattern = re.compile(fr'(<button[^>]+onClick=\{{{fn_name}\}}[^>]*>.*?</button>)', re.DOTALL)
    button_match = button_pattern.search(content)
    
    if button_match:
        orig_button = button_match.group(1)
        # Extract classes to reuse
        class_match = re.search(r'className=["\']([^"\']+)["\']', orig_button)
        btn_classes = class_match.group(1) if class_match else ""
        
        # Clean up classes for the new buttons
        # Remove width-full or specific margins if they might break the grid
        clean_classes = btn_classes.replace('w-full', '').replace('mt-10', 'mt-4').replace('mt-8', 'mt-4')
        
        new_buttons = f"""<div className="grid grid-cols-2 gap-4 mt-8">
                            <button onClick={{{fn_name}}} className="{{{clean_classes}}} text-[10px] uppercase tracking-widest">SVG</button>
                            <button onClick={{handleExportPNG}} className="{{{clean_classes}}} bg-slate-800 hover:bg-slate-900 text-[10px] uppercase tracking-widest text-white">PNG</button>
                        </div>"""
        
        content = content.replace(orig_button, new_buttons)

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Updated {filename}")
