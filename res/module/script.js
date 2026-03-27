import main from "./main.js";

let specials = [];
let reserves = [];
const stableBody = document.querySelector('#specialTable tbody');
const rtableBody = document.querySelector('#reserveTable tbody');
const addRowBtn = document.getElementById('addRow');
const sidebar = document.getElementById('sidebar');
const hamburger = document.getElementById('hamburger');
const overlay = document.getElementById('overlay');
const contentTopTitle = document.querySelector('.content-top-title');

export async function renderTable() {
    stableBody.querySelectorAll('tr:not(.editing)').forEach(tr => tr.remove());
    await ((await main).getSpecial(specials));
    specials.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${item.title}</td>
          <td>${item.type}</td>
          <td>NT$${item.price}</td>
          <td>${item.desc}</td>
          <td>
            ${item.img ? `<img src="${item.img}" width="80" alt="圖片">` : '尚未上傳'}
          </td>
          <td><button class="delete-btn">刪除</button></td>
        `;
        stableBody.appendChild(row);
    });

    rtableBody.querySelectorAll('tr:not(.editing)').forEach(tr => tr.remove());
    await ((await main).getReserve(reserves));
    reserves.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${item.title}</td>
          <td>${item.phone}</td>
          <td>NT$${item.email}</td>
          <td>${item.date}</td>
          <td>${item.time}</td>
          <td>${item.people}</td>
          <td>NT$${item.ps}</td>
          <td><button class="delete-btn">刪除</button></td>
        `;
        rtableBody.appendChild(row);
    });

    document.querySelectorAll('.delete-btn').forEach((btn, index) => {
        btn.addEventListener('click', () => {
            if (!confirm('確定要刪除嗎？')) return;

            const table = btn.closest('table');

            if (table.id === 'specialTable') {
                removeSItem(index);
            } else if (table.id === 'reserveTable') {
                removeRItem(index);
            }
        });
    });
}

addRowBtn.addEventListener('click', () => {
    const row = document.createElement('tr');
    row.classList.add('editing');
    const typeSet = new Set(specials.map(item => item.type));
    const select = document.createElement('select');
    typeSet.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        select.appendChild(option);
    });

    const newOption = document.createElement('option');
    newOption.value = "__new__";
    newOption.textContent = "＋新增類型";
    select.appendChild(newOption);

    row.innerHTML = `
        <td><input type="text" placeholder="名稱"></td>
        <td></td>
        <td><input type="number" placeholder="價格"></td>
        <td><input type="text" placeholder="描述"></td>
        <td>
            <img src="" width="80" alt="圖片">
        </td>
        <td>
        <button class="save-btn">儲存</button>
        <button class="cancel-btn">取消</button>
        <input type="file" id="fileInput">
        </td>
    `;
    row.querySelectorAll('td')[1].appendChild(select);
    row.querySelector('input[type="file"]').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = row.querySelector('img');
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    stableBody.appendChild(row);
    select.addEventListener('change', () => {
        if (select.value === "__new__") {
            const input = document.createElement('input');
            input.type = "text";
            input.placeholder = "輸入新類型";
            row.querySelectorAll('td')[1].appendChild(input);
        } else {
            // 如果不是新增類型，就移除可能存在的輸入框
            const extraInput = row.querySelectorAll('td')[1].querySelector('input[type=text]');
            if (extraInput) extraInput.remove();
        }
    });

    row.querySelector('.save-btn').addEventListener('click', async () => {
        let typeValue = select.value;
        if (typeValue === "__new__") {
            const extraInput = row.querySelectorAll('td')[1].querySelector('input[type=text]');
            if (extraInput && extraInput.value.trim() !== "") {
                typeValue = extraInput.value.trim();
            }
        }

        const newItem = {
            title: row.querySelector('input[placeholder="名稱"]').value,
            type: typeValue,
            price: row.querySelector('input[type=number]').value,
            desc: row.querySelector('input[placeholder="描述"]').value,
            img: ""
        };
        specials.push(newItem);
        const fileInput = row.querySelector('input[type="file"]');
        if (fileInput && fileInput.files.length > 0) {
            const file = fileInput.files[0];
            console.log("選到的檔案:", file.name);
            const url = await (await main).uploadImage(file);
            newItem.img = url;
        } else {
            console.log("沒有選擇檔案");
        }
        await (await main).saveSpecial(specials);
        row.classList.remove('editing');
        renderTable();
    });

    row.querySelector('.cancel-btn').addEventListener('click', () => {
        row.remove();
    });
});
function getStoragePathFromUrl(url) {
    try {
        const parts = url.split('/o/');
        if (parts.length < 2) return null;
        const pathWithParams = parts[1].split('?')[0];
        return decodeURIComponent(pathWithParams);
    } catch {
        return null;
    }
}
async function removeSItem(index) {
    const count = specials.filter(item => getStoragePathFromUrl(item.img) === getStoragePathFromUrl(specials[index].img)).length;
    if (count <= 1) {
        await (await main).removeImage(specials[index].img);
    }
    specials.splice(index, 1);
    await (await main).saveSpecial(specials);
    await renderTable();
}
async function removeRItem(index) {
    reserves.splice(index, 1);
    await (await main).saveReserve(reserves);
    await renderTable();
}

hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('show');
    overlay.classList.toggle('show');
});

overlay.addEventListener('click', () => {
    sidebar.classList.remove('show');
    overlay.classList.remove('show');
});

document.querySelectorAll('.topic a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.dataset.target;

        document.querySelectorAll('.table-container table').forEach(tbl => {
            tbl.style.display = 'none';
        });

        const targetTable = document.getElementById(targetId);
        if (targetTable) {
            targetTable.style.display = 'table';
            contentTopTitle.textContent = link.textContent;
        }
    });
});