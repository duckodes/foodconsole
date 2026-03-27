import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth, onAuthStateChanged, deleteUser, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, updatePassword, updateProfile } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { getDatabase, ref, push, get, remove, set } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-storage.js";
import fetcher from "./fetcher.js";
import { renderTable } from "./script.js";

const main = (async () => {
    const firebaseConfig = await fetcher.load('../res/config/firebaseConfig.json');
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const database = getDatabase(app);
    const storage = getStorage(app);

    const layout = document.querySelector('.layout');
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            layout.style.display = 'none';
            createLogin();
        } else {
            await renderTable();
        }
    });
    function createLogin() {
        const container = document.createElement('div');
        container.className = 'login-container';

        const title = document.createElement('h3');
        title.textContent = '登入';
        container.appendChild(title);

        const usernameLabel = document.createElement('label');
        usernameLabel.textContent = '帳號';
        container.appendChild(usernameLabel);

        const usernameInput = document.createElement('input');
        usernameInput.type = 'text';
        usernameInput.placeholder = '輸入帳號';
        container.appendChild(usernameInput);

        const passwordLabel = document.createElement('label');
        passwordLabel.textContent = '密碼';
        container.appendChild(passwordLabel);

        const passwordInput = document.createElement('input');
        passwordInput.type = 'password';
        passwordInput.placeholder = '輸入密碼';
        container.appendChild(passwordInput);

        const button = document.createElement('button');
        button.textContent = '登入';
        container.appendChild(button);

        button.onclick = async () => {
            const email = usernameInput.value;
            const password = passwordInput.value;
            if (title.textContent === '登入') {
                signInWithEmailAndPassword(auth, email, password)
                    .then(async (userCredential) => {
                        const user = userCredential.user;
                        if (user) {
                            layout.style.display = '';
                            container.remove();
                        }
                    })
                    .catch((error) => {
                        const errorCode = error.code;
                        console.log(errorCode);
                    });
            }
        };
        const handleKey = (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                button.click();
            }
        };
        passwordInput.addEventListener('focus', () => {
            passwordInput.addEventListener('keydown', handleKey);
        });
        passwordInput.addEventListener('blur', () => {
            passwordInput.removeEventListener('keydown', handleKey);
        });

        document.body.appendChild(container);
    }
    document.querySelector('.logout').addEventListener('click', () => {
        signOut(auth)
            .catch((error) => {
                console.log(error);
            });
    });

    return {
        getReserve: async (reserves) => {
            const reservesRef = ref(database, 'food/reserve');
            const data = (await get(reservesRef)).val();
            if (data) {
                reserves.length = 0;
                Object.values(data).forEach(item => {
                    reserves.push(item);
                });
            }
        },
        getSpecial: async (specials) => {
            const specialsRef = ref(database, 'food/special');
            const data = (await get(specialsRef)).val();
            if (data) {
                specials.length = 0;
                Object.values(data).forEach(item => {
                    specials.push(item);
                });
            }
        },
        saveReserve: async (reserves) => {
            const reservesRef = ref(database, 'food/reserve');
            await set(reservesRef, reserves);
        },
        saveSpecial: async (specials) => {
            const specialsRef = ref(database, 'food/special');
            await set(specialsRef, specials);
        },
        uploadImage: async (file) => {
            const fileRef = storageRef(storage, 'food/' + file.name);
            await uploadBytes(fileRef, file);
            const url = await getDownloadURL(fileRef);
            return url;
        },
        removeImage: async (url) => {
            if (!url || url.trim() === "") return;

            try {
                if (!url.includes('/o/')) {
                    throw new Error("URL 格式不正確，缺少 /o/");
                }
                if (!url.includes('?')) {
                    throw new Error("URL 格式不正確，缺少 ?");
                }

                const parts = url.split('/o/');
                const pathWithParams = parts[1]; // 這裡才會安全
                const path = decodeURIComponent(pathWithParams.split('?')[0]);

                const fileRef = storageRef(storage, path);
                await deleteObject(fileRef);

                console.log("圖片已刪除:", path);
            } catch (err) {
                console.error("刪除失敗:", err.message);
            }

        }
    }
})();
export default main;