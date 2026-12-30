export const ADMIN_MENU = [
    {
        name: 'Dashboard',
        iconPath: 'M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0 8h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1zm10 0h6a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0-18v4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1z',
        path: '/user/dashboard/home',
        subNav: [],
        color: '#4CAF50'
    },
    {
        name: 'Audit Repository',
        iconPath: 'M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z',
        path: '/user/audit/repository',
        subNav: [],
        color: '#FF6B35'
    },
    {
    name: 'Audit Review',
    iconPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
    path: '/user/audit-review/repository',
    adminOnly: true,
    subNav: [],
    color: '#2196F3'
},
    // {
    //     name: 'Master',
    //     iconPath: 'M12 2C7.58 2 4 3.79 4 6v12c0 2.21 3.58 4 8 4s8-1.79 8-4V6c0-2.21-3.58-4-8-4zm0 2c3.31 0 6 .9 6 2s-2.69 2-6 2-6-.9-6-2 2.69-2 6-2zm0 16c-3.31 0-6-.9-6-2v-3.03C7.46 15.61 9.58 16 12 16s4.54-.39 6-1.03V18c0 1.1-2.69 2-6 2zm0-6c-3.31 0-6-.9-6-2V8.97C7.46 9.61 9.58 10 12 10s4.54-.39 6-1.03V12c0 1.1-2.69 2-6 2z',
    //     path: '/user/master',
    //     color: '#673AB7',
    //     subNav: [
    //         {
    //             name: 'Document Master',
    //             iconPath: 'M6 2h8l4 4v16H6V2zm7 1.5V7h3.5L13 3.5zM8 10h8v1.5H8V10zm0 4h8v1.5H8V14zm0 4h5v1.5H8V18z',
    //             path: '/user/master/document-master',
    //             color: '#1976D2',
    //             subNav: []
    //         }
    //     ]
    // }
];