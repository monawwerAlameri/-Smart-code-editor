fetch('../components/header.html')
            .then(response => response.text())
            .then(data => document.getElementById('headerContainer').innerHTML = data);

        fetch('../components/footer.html')
            .then(response => response.text())
            .then(data => document.getElementById('footerContainer').innerHTML = data);