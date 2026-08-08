import sys

filepath = r'c:\Users\rt191\Videos\db\frontend\src\pages\EmailBuilder.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Swap HTML string generation
signoff_html = content.split('<!-- Sign-off -->')[1].split('<!-- Action Boxes -->')[0]
action_boxes_html = content.split('<!-- Action Boxes -->')[1].split('<!-- Footer -->')[0]

html_before_signoff = content.split('<!-- Sign-off -->')[0]
html_after_action = '<!-- Footer -->' + content.split('<!-- Footer -->')[1]

new_html_block = html_before_signoff + '<!-- Action Boxes -->' + action_boxes_html + '<!-- Sign-off -->' + signoff_html + html_after_action
content = new_html_block

# 2. Swap JSX rendering
jsx_signoff_start = '<div style={{ color: \'#334155\', fontSize: \'15px\', fontWeight: \'500\' }}>\n                  Thanks and Regards'
jsx_signoff_block = jsx_signoff_start + content.split(jsx_signoff_start)[1].split('<hr style={{ borderTop: \'1px solid #e2e8f0\', borderBottom: \'none\', margin: \'20px 0\' }} />')[0]

jsx_action_start = '<div>\n                  <label style={{ fontSize: \'13px\', color: \'#64748b\', fontWeight: \'600\', marginBottom: \'15px\', display: \'block\', textTransform: \'uppercase\' }}>Action Boxes'
jsx_action_block = jsx_action_start + content.split(jsx_action_start)[1].split('{/* Manage Box Modal (Popup Card) */}')[0]

# Combine them swapped
jsx_before = content.split(jsx_signoff_start)[0]
jsx_after = '{/* Manage Box Modal (Popup Card) */}' + content.split('{/* Manage Box Modal (Popup Card) */}')[1]

new_jsx_block = jsx_before + jsx_action_block + '\n\n                <hr style={{ borderTop: \'1px solid #e2e8f0\', borderBottom: \'none\', margin: \'20px 0\' }} />\n\n                ' + jsx_signoff_block + jsx_after

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(new_jsx_block)

print('Swapped successfully')
